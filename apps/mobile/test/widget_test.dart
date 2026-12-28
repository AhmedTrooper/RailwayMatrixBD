import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:railwaymatrixbd/app/app.dart';
import 'package:railwaymatrixbd/core/storage/preferences_provider.dart';
import 'package:railwaymatrixbd/core/theme/app_themes.dart';
import 'package:railwaymatrixbd/core/theme/theme_controller.dart';
import 'package:railwaymatrixbd/features/auth/data/auth_repository.dart';
import 'package:railwaymatrixbd/features/auth/domain/auth_credentials.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/entities/route_search_models.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/entities/seat_type.dart';
import 'package:railwaymatrixbd/features/ticket_solver/domain/entities/train_route_info.dart';
import 'package:railwaymatrixbd/features/ticket_solver/presentation/controllers/journey_controller.dart';
import 'package:railwaymatrixbd/features/ticket_solver/presentation/widgets/route_graph_canvas.dart';
import 'package:railwaymatrixbd/features/ticket_solver/presentation/widgets/segmented_ticket_list.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  Future<ProviderContainer> pumpAppAtSize(
    WidgetTester tester,
    Size size,
  ) async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();

    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final container = ProviderContainer(
      overrides: [
        sharedPreferencesProvider.overrideWithValue(prefs),
        initialAuthCredentialsProvider.overrideWithValue(
          const AuthCredentials(
            token: 'test-token',
            ssdk: 'test-ssdk',
            uudid: 'test-uudid',
          ),
        ),
      ],
    );
    addTearDown(container.dispose);

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const RailwayMatrixApp(),
      ),
    );
    await tester.pumpAndSettle();
    return container;
  }

  testWidgets('defaults to Catppuccin Mocha and switches all 6 themes', (
    tester,
  ) async {
    final container = await pumpAppAtSize(tester, const Size(1280, 800));
    expect(container.read(themeControllerProvider), AppThemeId.catppuccin);
    expect(find.text('No train route loaded'), findsOneWidget);

    for (final theme in AppThemeId.values) {
      container.read(themeControllerProvider.notifier).setTheme(theme);
      await tester.pumpAndSettle();
      expect(container.read(themeControllerProvider), theme);
      expect(tester.takeException(), isNull);
    }
  });

  testWidgets(
    'renders Solver, Session, and Themes with zero overflow from 240x320 to 4K',
    (tester) async {
      for (final size in const [
        Size(240, 320),
        Size(320, 240),
        Size(320, 568),
        Size(412, 892),
        Size(768, 1024),
        Size(1440, 900),
        Size(2560, 1440),
        Size(3840, 2160),
      ]) {
        await pumpAppAtSize(tester, size);
        expect(tester.takeException(), isNull, reason: 'Solver at $size');

        await tester.tap(find.text('Session'));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull, reason: 'Session at $size');

        await tester.tap(find.text('Themes'));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull, reason: 'Themes at $size');

        await tester.tap(find.text('Solver'));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull, reason: 'Solver return $size');
      }
    },
  );

  testWidgets(
    'picker sheet renders START/END boundaries and corridor handles Swap/same-station warning',
    (tester) async {
      final container = await pumpAppAtSize(tester, const Size(390, 844));
      await tester.tap(find.text('Choose origin'));
      await tester.pumpAndSettle();

      expect(find.text('▲ START (256)'), findsOneWidget);
      expect(find.text('Abdulpur'), findsOneWidget);

      await tester.enterText(find.byType(TextField), 'Dhaka');
      await tester.pumpAndSettle();
      expect(find.text('▼ END'), findsOneWidget);

      await tester.tap(find.text('Dhaka').last);
      await tester.pumpAndSettle();
      expect(container.read(journeyControllerProvider).originStation, 'Dhaka');

      container
          .read(journeyControllerProvider.notifier)
          .setDestinationStation('Dhaka');
      await tester.pumpAndSettle();
      expect(
        find.text('Origin and Destination must be different.'),
        findsOneWidget,
      );

      container
          .read(journeyControllerProvider.notifier)
          .setDestinationStation('Rajshahi');
      await tester.pumpAndSettle();
      await tester.tap(find.text('Swap'));
      await tester.pumpAndSettle();
      expect(
        container.read(journeyControllerProvider).originStation,
        'Rajshahi',
      );
      expect(
        container.read(journeyControllerProvider).destinationStation,
        'Dhaka',
      );
    },
  );

  testWidgets(
    'RouteGraphCanvas and SegmentedTicketList render cleanly at 240x320 and 1440x900',
    (tester) async {
      const result = RouteSearchResult(
        status: SearchOutcomeStatus.found,
        segments: [
          RouteSegmentResult(
            fromIndex: 0,
            toIndex: 2,
            fromCity: 'Dhaka',
            toCity: 'Tangail',
            boardingDate: '2026-12-28',
            seats: [
              SeatType(
                type: 'S_CHAIR',
                fare: '180',
                vatAmount: 0,
                seatCounts: SeatCounts(online: 12, offline: 4),
              ),
            ],
            fromCache: false,
            fetchedAt: 1000000,
          ),
          RouteSegmentResult(
            fromIndex: 2,
            toIndex: 4,
            fromCity: 'Tangail',
            toCity: 'Rajshahi',
            boardingDate: '2026-12-28',
            seats: [
              SeatType(
                type: 'SNIGDHA',
                fare: '610',
                vatAmount: 92,
                seatCounts: SeatCounts(online: 0, offline: 6),
              ),
            ],
            fromCache: true,
            fetchedAt: 1000000,
          ),
        ],
        pathIndices: [0, 2, 4],
        checkedEdges: [],
        deadStopIndices: [3],
        notOnSaleStops: [],
        apiCalls: 2,
        cacheHits: 1,
        oldestCacheTimestamp: 1000000,
      );

      const stops = [
        TrainStopInfo(city: 'Dhaka', departureTime: '06:00 am BST'),
        TrainStopInfo(city: 'Joydebpur', departureTime: '06:50 am BST'),
        TrainStopInfo(city: 'Tangail', departureTime: '07:55 am BST'),
        TrainStopInfo(city: 'Ishwardi Bypass', departureTime: '10:05 am BST'),
        TrainStopInfo(city: 'Rajshahi', arrivalTime: '11:40 am BST'),
      ];

      for (final size in const [Size(240, 320), Size(1440, 900)]) {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        await tester.pumpWidget(
          MaterialApp(
            theme: buildAppThemeData(getThemeSpec(AppThemeId.catppuccin)),
            home: Scaffold(
              body: SingleChildScrollView(
                padding: const EdgeInsets.all(8),
                child: Column(
                  children: [
                    RouteGraphCanvas(
                      routeList: stops.map((s) => s.city).toList(),
                      stopsInfo: stops,
                      startIndex: 0,
                      endIndex: 4,
                      result: result,
                      selectedSegmentIndex: 0,
                      onSelectSegment: (_) {},
                    ),
                    const SizedBox(height: 12),
                    SegmentedTicketList(
                      trainName: 'DHUMKETU EXPRESS (769)',
                      segments: result.segments,
                      selectedSegmentIndex: 0,
                      onSelectSegment: (_) {},
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull, reason: 'Results at $size');
        expect(find.text('2-ticket route'), findsOneWidget);
      }
    },
  );
}
