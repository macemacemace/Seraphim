import { Link } from "react-router";

const contactEmail = "martin2jakovoski@gmail.com";

export default function AboutPage() {
  return (
    <main className="info-page">
      <h1>About Seraphim</h1>
      <p>
        Seraphim is a marketplace for students of every faculty and university.
        Sell the books, notes and things you no longer need, offer a service
        like tutoring, and find what you need from students near you.
      </p>

      <h2>How it works</h2>
      <ol>
        <li>
          Create an account and post a listing: an item with photos, or a
          service.
        </li>
        <li>
          The feed shows listings within 50 km of you, newest first. If you
          don't share your location, you see all listings.
        </li>
        <li>
          Interested? Message the seller. You agree on the price and the meeting
          between yourselves.
        </li>
        <li>Meet, check the item and pay in person.</li>
      </ol>
      <p>
        Seraphim only connects buyers and sellers. It is not part of the sale
        and doesn't handle any payments.
      </p>

      <h2>Stay safe</h2>
      <ul>
        <li>Meet in a public place, like your faculty, a library or a cafe.</li>
        <li>Check the item before you pay.</li>
        <li>
          Never send money in advance, and never share passwords or bank details
          in the chat.
        </li>
        <li>If something feels wrong, walk away.</li>
      </ul>

      <h2>Rules</h2>
      <p>
        Please read the <Link to="/terms">Terms</Link> before you post, and the{" "}
        <Link to="/privacy">Privacy Policy</Link> to see what data Seraphim
        keeps.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, a problem with a listing, or a request about your data:{" "}
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
      </p>

      <h2>Made by</h2>
      <p>
        Seraphim was built by Martin Jakovoski. See more of my work at{" "}
        <a
          href="https://martinjakovoski.dev"
          target="_blank"
          rel="noopener noreferrer"
        >
          martinjakovoski.dev
        </a>
        .
      </p>
    </main>
  );
}
