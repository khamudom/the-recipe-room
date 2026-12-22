import Image from "next/image";
import styles from "./about.module.css";
import { LegalLinks } from "../legal-links/legal-links";

export function About() {
  return (
    <div className={styles.about}>
      <p className={styles.tagline}>Every recipe has a story worth keeping.</p>
      <p>
        The Recipe Room began with a familiar kitchen problem. Was that recipe
        in a cookbook, on a scrap of paper, or saved on my phone? Now the dishes
        you love can live together in one personal cookbook.
      </p>

      <h3>Build your collection</h3>
      <p>
        Sign in to write your own recipes or import them from photos, a recipe
        website or an Instagram link and caption. Keep source links, cooking
        tips and supplied nutrition facts in your cookbook. Recipes you add are private to your account. Add a cover photo
        from your camera, device or clipboard.
      </p>

      <h3>Make it your own</h3>
      <p>
        Choose one of your recipes for your home page spotlight, or let
        Surprise me pick another from your cookbook. Save favorites, organize
        collections, share recipes and return to recently viewed dishes. You can also remove public recipes from your own cookbook without removing them for other cooks, and restore them whenever you like.
      </p>

      <h3>Cook and remember</h3>
      <p>
        Browse public recipes, adjust servings, add ingredients to your
        shopping list and follow each step in cooking mode, even as a guest.
        Sign in to keep a cooking history, rate recipes and record private
        notes in your Recipe Journal about what worked, what you’d change,
        or who came back for seconds.
      </p>

      <section className={styles.chef}>
        <Image
          src="/assets/cookbook/milo.webp"
          alt=""
          width={68}
          height={68}
        />
        <div>
          <h3>Meet Chef Milo</h3>
          <p>
            Sign in to chat with your AI kitchen helper about substitutions,
            cooking techniques or turning what’s in the fridge into dinner.
            Revisit your past conversations whenever you need a little inspiration.
          </p>
        </div>
      </section>
      <LegalLinks />
    </div>
  );
}
