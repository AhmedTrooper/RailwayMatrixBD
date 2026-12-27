export default function AmbientMeshBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div className="rail-grid-bg absolute inset-0 opacity-65" />
      <div
        className="absolute -top-48 -left-36 size-[42rem] rounded-full sm:size-[54rem]"
        style={{
          background:
            "radial-gradient(circle at 38% 38%, rgba(29, 78, 216, 0.24) 0%, rgba(11, 25, 66, 0.1) 42%, transparent 72%)",
        }}
      />
      <div
        className="absolute top-6 -right-36 size-[38rem] rounded-full sm:size-[48rem]"
        style={{
          background:
            "radial-gradient(circle at 55% 45%, rgba(2, 132, 199, 0.18) 0%, rgba(8, 32, 50, 0.08) 44%, transparent 72%)",
        }}
      />
      <div
        className="absolute -bottom-48 left-[10%] size-[40rem] rounded-full sm:size-[50rem]"
        style={{
          background:
            "radial-gradient(circle at 45% 55%, rgba(67, 56, 202, 0.16) 0%, rgba(19, 17, 58, 0.06) 44%, transparent 72%)",
        }}
      />
    </div>
  );
}
