export default function ErrorFallback({ message = "Something went wrong" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <div className="text-4xl">⚠️</div>
      <p className="text-text-secondary text-sm">{message}</p>
    </div>
  );
}
