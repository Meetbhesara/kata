export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold tracking-tight text-indigo-600">
            EventHub
          </h1>
          <span className="text-sm text-slate-500">
            Event Ticket Booking System
          </span>
        </div>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        <p className="text-slate-600">
          Upcoming events and ticket booking will appear here.
        </p>
      </main>
    </div>
  );
}
