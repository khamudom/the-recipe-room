import Image from "next/image";
import styles from "./about.module.css";

export function About() {
  return (
    <div className={styles.about}>
      <p className={styles.tagline}>Every recipe has a story worth keeping.</p>
      <p>
        The Recipe Room began with a familiar kitchen problem. Was that recipe
        in a cookbook, on a scrap of paper, or saved on my phone? Now the
        dishes you love can live together in one personal cookbook.
      </p>

      <h3>Build your collection</h3>
      <p>
        Write a recipe or import one from a photo. Tap the heart to save a
        favorite, or gather recipes into collections like Sunday Suppers.
      </p>

      <h3>Cook and remember</h3>
      <p>
        Add ingredients to your shopping list and follow the recipe step by
        step. Keep a note in your Recipe Journal about what worked, what
        you’d change, or who came back for seconds.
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
            Your AI kitchen helper can suggest a substitute for a missing
            ingredient or help you turn what’s in the fridge into dinner.
          </p>
        </div>
      </section>
    </div>
  );
}
