// CoinGecko in the front line (owner, 2026-12-11: "this project is about them."). One place for every
// CoinGecko credit, so the look and links stay the same.
// CoinGecko has NOT agreed to sponsor anything (owner, 2026-12-12). Credit the data only: "Live market
// data by CoinGecko". Never claim a sponsorship, a prize or sponsored rewards.
//
// Logo: we don't draw or copy CoinGecko's logo. Until the owner adds the official file from
// CoinGecko's brand kit, the mark is their name as plain text in brand green. To switch to the
// real logo, put it at public/brand/partners/coingecko.svg and set COINGECKO_LOGO below.
// Arnold is NOT CoinGecko's mascot until they agree (master brief): keep these credits apart from him.

const COINGECKO_LOGO: string | null = null; // e.g. "/brand/partners/coingecko.svg"
const HOME = "https://www.coingecko.com";

/** CoinGecko's page for a coin (CoinGecko API id, e.g. "solana"). */
export const coinPage = (coin?: string) => (coin ? `${HOME}/en/coins/${encodeURIComponent(coin)}` : HOME);

function Wordmark() {
  return COINGECKO_LOGO ? <img src={COINGECKO_LOGO} alt="CoinGecko" className="cg__logo" /> : <b className="cg__word">CoinGecko</b>;
}

/** "Data powered by CoinGecko" credit: links to CoinGecko (or the coin's page). */
export function CoinGeckoCredit({ coin, lead = "Data powered by", extra, live, dark }: { coin?: string; lead?: string; extra?: string; live?: boolean; dark?: boolean }) {
  return (
    <p className={`cg cg--credit${dark ? " cg--dark" : ""}`}>
      {live && <span className="cg__pulse" aria-hidden />}
      <span className="cg__lead">{lead}</span>{" "}
      <a href={coinPage(coin)} target="_blank" rel="noreferrer" className="cg__link">
        <Wordmark />
      </a>
      {extra && <span className="cg__extra"> · {extra}</span>}
    </p>
  );
}

/** "See <coin> on CoinGecko" button after a real-data question. */
export function SeeOnCoinGecko({ coin, coinName }: { coin: string; coinName: string }) {
  return (
    <a className="cg cg--button" href={coinPage(coin)} target="_blank" rel="noreferrer">
      See {coinName} on <Wordmark /> <span aria-hidden>↗</span>
    </a>
  );
}

/** Data-credit ribbon on results, mastery challenges and the Daily Rival. Credits the data, never a sponsorship. */
export function CoinGeckoSponsor({ what = "Live market data by" }: { what?: string }) {
  return (
    <a className="cg cg--sponsor" href={HOME} target="_blank" rel="noreferrer">
      <span>{what}</span> <Wordmark />
    </a>
  );
}
