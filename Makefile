APP_DIR := apps/desktop
TAURI_DIR := apps/desktop/src-tauri
MOBILE_DIR := apps/mobile

.DEFAULT_GOAL := help
.PHONY: install tauri-dev tauri-android-dev tauri-build tauri-android-build build lint test fmt clippy check add mobile-install mobile-fmt mobile-fmt-check mobile-analyze mobile-test mobile-check mobile-build-apk mobile-build-aab help

help: ## show available targets
	@grep -E '^[a-zA-Z0-9_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*## "}{printf "  %-22s %s\n", $$1, $$2}'

install: ## bun install (apps/desktop)
	cd $(APP_DIR) && bun install

tauri-dev: ## bun run tauri dev (desktop dev loop)
	cd $(APP_DIR) && bun run tauri dev

tauri-android-dev: ## bun run tauri android dev (android dev loop)
	cd $(APP_DIR) && bun run tauri android dev

tauri-build: ## bun run tauri build (export TAURI_SIGNING_PRIVATE_KEY + PASSWORD first, updater signing needs them)
	cd $(APP_DIR) && bun run tauri build

tauri-android-build: ## bun run tauri android build
	cd $(APP_DIR) && bun run tauri android build

build: ## bun run build (tsc + vite build, frontend only)
	cd $(APP_DIR) && bun run build

lint: ## bun run lint (tsc --noEmit, frontend only)
	cd $(APP_DIR) && bun run lint

test: ## bun test (offline unit tests, apps/desktop)
	cd $(APP_DIR) && bun test

fmt: ## cargo fmt (src-tauri)
	cd $(TAURI_DIR) && cargo fmt

clippy: ## cargo clippy (src-tauri)
	cd $(TAURI_DIR) && cargo clippy

check: ## cargo check (src-tauri)
	cd $(TAURI_DIR) && cargo check

add: ## bun add <deps> in apps/desktop, e.g. make add ARGS="clsx tailwind-merge"
	cd $(APP_DIR) && bun add $(ARGS)

mobile-install: ## flutter pub get (apps/mobile)
	cd $(MOBILE_DIR) && flutter pub get

mobile-fmt: ## dart format lib test (apps/mobile)
	cd $(MOBILE_DIR) && dart format lib test

mobile-fmt-check: ## dart format check without rewriting (apps/mobile)
	cd $(MOBILE_DIR) && dart format --output=none --set-exit-if-changed lib test

mobile-analyze: ## flutter analyze --fatal-infos (apps/mobile)
	cd $(MOBILE_DIR) && flutter analyze --fatal-infos

mobile-test: ## flutter test (apps/mobile)
	cd $(MOBILE_DIR) && flutter test

mobile-check: mobile-fmt-check mobile-analyze mobile-test ## run all Flutter pre-commit checks

mobile-build-apk: ## flutter build apk --release (apps/mobile)
	cd $(MOBILE_DIR) && flutter build apk --release

mobile-build-aab: ## flutter build appbundle --release (apps/mobile)
	cd $(MOBILE_DIR) && flutter build appbundle --release
