import React, { Suspense } from "react";

// Disable OpenUI devtools auto-mount in dev environment to avoid preview iframe conflicts
if (typeof globalThis !== "undefined") {
  try {
    (globalThis as any)[Symbol.for("openui.devtools.autoMount")] = true;
  } catch {}
}

const LazyRenderer = React.lazy(async () => {
  const [{ Renderer }, { aivaLibrary }] = await Promise.all([
    import("@openuidev/react-lang"),
    import("@/lib/aiva-ui-library"),
  ]);
  return {
    default: ({ code, isStreaming }: { code: string; isStreaming?: boolean }) => (
      <Renderer library={aivaLibrary} response={code} isStreaming={isStreaming ?? false} />
    ),
  };
});

class OpenUiErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  override componentDidCatch(error: any) {
    console.warn("[OpenUI] Render error, falling back to clean block:", error);
  }
  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function OpenUiBlock({ code, isStreaming }: { code: string; isStreaming?: boolean }) {
  const fallback = (
    <pre className="my-2 rounded-xl border border-border/80 bg-secondary/50 p-3 text-xs overflow-auto font-mono text-foreground">
      {code}
    </pre>
  );

  return (
    <OpenUiErrorBoundary fallback={fallback}>
      <Suspense fallback={<div className="my-2 h-16 animate-pulse rounded-xl bg-muted/40" />}>
        <div className="my-2.5 rounded-xl border border-border/80 bg-card/60 p-1 shadow-sm">
          <LazyRenderer code={code} isStreaming={isStreaming ?? false} />
        </div>
      </Suspense>
    </OpenUiErrorBoundary>
  );
}
