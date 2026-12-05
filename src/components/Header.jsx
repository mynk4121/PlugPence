export default function Header() {
  return (
    <header className="header">
      <a className="brand" href="#top">
        <img src="/favicon.svg" alt="" width="36" height="36" />
        <span>PlugPence</span>
      </a>
      <nav className="nav" aria-label="Main">
        <a href="#calculators">Calculators</a>
        <a href="#ai">Use with AI</a>
        <a href="#how">How it works</a>
      </nav>
    </header>
  );
}
