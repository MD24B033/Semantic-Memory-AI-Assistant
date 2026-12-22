// Simulate the code editor destination for formatted text.
interface Props {
  content: string | null;
}

export default function EditorSurface({ content }: Props) {
  return (
    <pre className="h-full overflow-auto border-l border-border-strong bg-black/20 p-3 text-xs leading-relaxed text-ink-dim">
      {`// scratch.ts
function greet(name: string) {
${content ? `  // ${content}` : '  // cursor is here'}
}
`}
    </pre>
  );
}
