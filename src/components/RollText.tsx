export default function RollText({ children }: { children: string }) {
  return (
    <span className="roll relative inline-flex overflow-hidden align-top">
      <span className="block">{children}</span>
      <span className="absolute left-0 top-full block" aria-hidden>
        {children}
      </span>
    </span>
  );
}
