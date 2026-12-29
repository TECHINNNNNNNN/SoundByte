import styles from './Credits.module.css'

// Like the end of a film. Scrolling makes them roll, and the last word stops in the middle of the window.
export default function Credits() {
  return (
    <footer className={styles.credits}>
      <h2 className="sr-only">Credits</h2>
      <dl className={styles.list}>
        <div>
          <dt lang="th">อากง</dt>
          <dd>Himself</dd>
        </div>
        <div>
          <dt lang="th">อาม่า</dt>
          <dd>Herself</dd>
        </div>
        <div className={styles.gap}>
          <dt>Pictures</dt>
          <dd>AI. There was no camera.</dd>
        </div>
        <div>
          <dt>Voices</dt>
          <dd>Also AI</dd>
        </div>
        {/* the license asks for the names, the links and what was changed */}
        <div className={styles.gap}>
          <dt>Handwriting</dt>
          <dd>A real person's</dd>
          <dd>
            <a href="https://doi.org/10.25380/iastate.10062203.v2">CSAFE Handwriting Database</a>
          </dd>
          <dd>Amy Crawford</dd>
          <dd>Anyesha Ray</dd>
          <dd>Alicia Carriquiry</dd>
          <dd>James Kruse</dd>
          <dd>Marc Peterson</dd>
          <dd>Iowa State University</dd>
          <dd>
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, cut into letters, made into new words
            and recolored
          </dd>
        </div>
        <div className={styles.gap}>
          <dt>Everything else</dt>
          <dd>Techin Chompooborisuth</dd>
          <dd>
            <a href="https://techinboom.com">techinboom.com</a>
          </dd>
          <dd>
            <a href="https://www.linkedin.com/in/techin-chompooborisuth-396b19268">LinkedIn</a>
          </dd>
          <dd>
            <a href="https://github.com/TECHINNNNNNNN/SoundByte">GitHub</a>
          </dd>
        </div>
      </dl>
      <p className={styles.gap}>No cats were woken up.</p>
      <p className={styles.end} lang="th">
        จบบริบูรณ์
      </p>
    </footer>
  )
}
