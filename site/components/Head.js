export default function Head({ kicker, title, children, center, as: H = 'h2' }) {
  return (
    <header className={`head${center ? ' center' : ''}`}>
      <p className="kicker">{kicker}</p>
      <H>{title}</H>
      {children && <p className="lede">{children}</p>}
    </header>
  );
}
