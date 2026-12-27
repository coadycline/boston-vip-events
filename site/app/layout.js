import '@fontsource/anton/400.css';
import '@fontsource-variable/inter';
import './globals.css';
import Nav from '../components/Nav';
import Footer from '../components/Footer';

export const metadata = {
  metadataBase: new URL('https://seatstosuites.com'),
  title: { default: 'Seats To Suites — Private Event Hospitality & VIP Experiences in Boston', template: '%s · Seats To Suites' },
  description: 'VIP event hospitality, premium seating solutions, private suites, and concierge-level experiences through a trusted network of hospitality partners.',
  openGraph: { images: ['/img/hero.webp'], siteName: 'Seats To Suites', type: 'website' },
};
// Rebuild hourly so past events drop off every page, including the footer.
export const revalidate = 3600;
export const viewport = { themeColor: '#050403' };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
