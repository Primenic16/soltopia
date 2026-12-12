// CoinGecko in the front line (owner, 2026-12-11: "this project is about them."). One place for every
// CoinGecko credit, so the look and links stay the same.
// CoinGecko has NOT agreed to sponsor anything (owner, 2026-12-12). Credit the data only: "Live market
// data by CoinGecko". Never claim a sponsorship, a prize or sponsored rewards.
//
// Logo: CoinGecko's official files (owner OK'd, 2026-12-12), from CoinGecko's developer docs, in
// public/brand/partners/: the wordmark (light and dark versions) and the round gecko mark. Shown as
// given: never recoloured or stretched (width and height keep the file's aspect), with clear space
// around them on a plain background.
// Arnold is NOT CoinGecko's mascot until they agree (master brief): keep these credits apart from him.

const LOGO = {
  light: "/brand/partners/coingecko-api-light.png", // 512×89, for light backgrounds
  dark: "/brand/partners/coingecko-api-dark.png", // 512×89, for dark backgrounds
  mark: "/brand/partners/coingecko-mark.svg", // 256×259
};
const HOME = "https://www.coingecko.com";

/** CoinGecko's page for a coin (CoinGecko API id, e.g. "solana"). */
export const coinPage = (coin?: string) => (coin ? `${HOME}/en/coins/${encodeURIComponent(coin)}` : HOME);

function Wordmark({ dark }: { dark?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={dark ? LOGO.dark : LOGO.light} alt="CoinGecko" width={512} height={89} className="cg__logo" />;
}

/** CoinGecko's round mark, for small chips and the source toast. Decorative: the text beside it says "CoinGecko". */
export function CoinGeckoMark({ className = "" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={LOGO.mark} alt="" aria-hidden width={256} height={259} className={`cg__mark ${className}`} />;
}

/** "Data powered by CoinGecko" credit: links to CoinGecko (or the coin's page). */
export function CoinGeckoCredit({ coin, lead = "Data powered by", extra, live, dark }: { coin?: string; lead?: string; extra?: string; live?: boolean; dark?: boolean }) {
  return (
    <p className={`cg cg--credit${dark ? " cg--dark" : ""}`}>
      {live && <span className="cg__pulse" aria-hidden />}
      <span className="cg__lead">{lead}</span>{" "}
      <a href={coinPage(coin)} target="_blank" rel="noreferrer" className="cg__link">
        <Wordmark dark={dark} />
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
