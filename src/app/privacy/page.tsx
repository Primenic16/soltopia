import type { Metadata } from "next";
import Link from "next/link";

// Privacy policy for the website and the store apps (Google Play / App Store need a public URL:
// https://soltopia.live/privacy; also on soltopia.machineprime.workers.dev). Keep it true to the code: if a feature starts
// sending new data anywhere, update this page in the same change. Facts checked 2026-12-11.
export const metadata: Metadata = {
  title: "Privacy policy · Soltopia",
  description: "What Soltopia does and does not do with your data.",
};

const UPDATED = "11 December 2026";
// Contact for privacy questions (owner, 2026-12-11). Use the same address on the store listings.
const CONTACT = "primeforgedevs@gmail.com";

export default function PrivacyPage() {
  return (
    <main className="privacy">
      <style>{CSS}</style>
      <article>
        <p className="privacy__kicker">Soltopia</p>
        <h1>Privacy policy</h1>
        <p className="privacy__updated">Last updated {UPDATED}</p>

        <p className="privacy__lead">
          Soltopia is a game that teaches how crypto markets and charts work. You don&apos;t need an account. Your progress stays on your device. We
          don&apos;t sell data, show ads or use analytics or tracking.
        </p>

        <h2>What stays on your device</h2>
        <ul>
          <li>Your progress: missions, XP, streaks, $TOPIA points and shop items.</li>
          <li>
            What you tell the game during setup: the name you pick, your goal and level, your character&apos;s look, and the answers about gender and
            being 18 or older (used only to choose your rival and the tone of the jokes).
          </li>
          <li>Settings such as sound on or off and the daily reminder.</li>
        </ul>
        <p>
          This is kept in your browser&apos;s or the app&apos;s local storage. It is never sent to us. Deleting the app or clearing the site&apos;s data
          erases it. A save code, if you make one, is only copied to your clipboard. Where it goes after that is up to you.
        </p>

        <h2>What our server receives</h2>
        <p>Some screens ask our server for live market questions. Those requests carry only what is needed to build them:</p>
        <ul>
          <li>the Daily Rival: your level number;</li>
          <li>the Daily Quest: today&apos;s date and the list of missions you have cleared;</li>
          <li>charts and challenges: which coin and time frame to show.</li>
        </ul>
        <p>
          None of this includes your name or any account or device ID. Our server gets market data from <strong>CoinGecko</strong> using our own key.
          None of your data is sent to CoinGecko. The server runs on <strong>Cloudflare</strong>. Like any web host, Cloudflare handles standard
          connection data, such as your IP address, in order to deliver the pages. We don&apos;t keep logs of who played or what they answered.
        </p>

        <h2>Optional Solana wallet</h2>
        <p>
          You never need a wallet. If you connect one to record an achievement, your wallet signs a small record on Solana <strong>devnet</strong> (a
          test network with no real money). Our server then checks that record using your <strong>public</strong> wallet address and the transaction
          signature. Soltopia never sees or stores private keys or seed phrases, and it can&apos;t move funds. Anything recorded on a blockchain is
          public by design.
        </p>

        <h2>Reminders</h2>
        <p>
          In the phone app you can turn on a daily reminder for the Daily Rival. It is a notification your phone schedules for itself, and no push
          server is involved. You can switch it off in your phone&apos;s settings at any time.
        </p>

        <h2>No real money, no advice</h2>
        <p>
          Soltopia uses real, live market data from CoinGecko for practice questions only. There is no real money, no trading and nothing to buy.
          $TOPIA are in-game points with no real-world value, and they can&apos;t be bought, sold or withdrawn. Nothing in the game is financial
          advice.
        </p>

        <h2>Links to other sites</h2>
        <p>
          Some screens link to other sites, such as CoinGecko, wallet makers, X or Wikimedia Commons for picture credits. Those sites have their own
          privacy policies.
        </p>

        <h2>Children</h2>
        <p>
          Soltopia is not directed at children under 13, and we don&apos;t knowingly collect anything from them. Since the game stores everything on
          the device, there is nothing on our side to delete.
        </p>

        <h2>Changes and contact</h2>
        <p>
          If this policy changes, we will update this page and its date. For questions, contact us at <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>

        <p className="privacy__back">
          <Link href="/play">Back to the island</Link>
        </p>
      </article>
    </main>
  );
}

const CSS = `
.privacy { min-height: 100dvh; background: #F7F2FF; color: #1f1636; font-family: var(--font-body), system-ui, sans-serif;
  padding: max(24px, env(safe-area-inset-top)) 20px max(40px, env(safe-area-inset-bottom)); }
.privacy article { max-width: 680px; margin: 0 auto; line-height: 1.6; font-size: 17px; }
.privacy__kicker { margin: 0; font-family: var(--font-display), system-ui, sans-serif; color: #7b3cf0; letter-spacing: .04em; font-size: 18px; }
.privacy h1 { margin: 4px 0 0; font-family: var(--font-display), system-ui, sans-serif; font-weight: 400; font-size: clamp(34px, 8vw, 48px); line-height: 1.05; }
.privacy__updated { margin: 6px 0 20px; color: #6b6185; font-size: 14px; font-weight: 700; }
.privacy__lead { background: #fff; border: 2px solid #1f1636; border-radius: 20px; padding: 16px 18px; box-shadow: 0 4px 0 #1f1636; font-weight: 700; }
.privacy h2 { margin: 30px 0 6px; font-size: 21px; font-weight: 900; }
.privacy ul { list-style: disc; padding-left: 22px; margin: 8px 0; }
.privacy li::marker { color: #7b3cf0; }
.privacy li { margin: 4px 0; }
.privacy a { color: #6d28d9; font-weight: 800; }
.privacy__back { margin-top: 32px; }
`;
