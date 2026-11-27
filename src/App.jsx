import { useEffect, useState } from 'react';
import { isLocalPreview, MAX_SYMPTOM_LENGTH, requestPrediction } from './prediction';
import './App.css';

const PHARMACY_URL = 'https://www.google.com/maps/search/?api=1&query=pharmacy+near+me';
const pages = [
  { id: 'home', label: 'Home' },
  { id: 'care', label: 'Find care' },
  { id: 'visit', label: 'Prepare for a visit' },
];

function currentPage() {
  return pages.find(page => '#' + page.id === window.location.hash)?.id || 'home';
}

function Preview() {
  const [symptoms, setSymptoms] = useState('');
  const [tags, setTags] = useState([]);
  const [state, setState] = useState({ status: 'idle' });

  function addSymptom(event) {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || !symptoms.trim()) return;
    event.preventDefault();
    setTags([...tags, symptoms.trim()]);
    setSymptoms('');
    setState({ status: 'idle' });
  }

  async function analyze(event) {
    event.preventDefault();
    if (state.status === 'loading') return;
    const query = [...tags, symptoms.trim()].filter(Boolean).join(', ');
    if (!query || query.length > MAX_SYMPTOM_LENGTH) {
      setState({ status: 'error', message: 'Enter 1 to 1,000 characters of synthetic symptoms.' });
      return;
    }
    setState({ status: 'loading' });
    try {
      const result = await requestPrediction(query);
      setState({ status: 'done', result });
    } catch (error) {
      setState({ status: 'error', message: error.message });
    }
  }

  const loading = state.status === 'loading';
  return (
    <section className="card preview" aria-labelledby="preview-heading">
      <h2 id="preview-heading">Local model preview</h2>
      <p id="preview-help">Use synthetic examples only. Results are for engineering review.</p>
      <form onSubmit={analyze}>
        <fieldset disabled={loading}>
          <label htmlFor="symptoms">Synthetic symptoms</label>
          <input
            id="symptoms"
            value={symptoms}
            maxLength={MAX_SYMPTOM_LENGTH}
            aria-describedby="preview-help symptom-help"
            onChange={event => {
              setSymptoms(event.target.value);
              setState({ status: 'idle' });
            }}
            onKeyDown={addSymptom}
          />
          <small id="symptom-help">Press Enter to add a symptom to the list.</small>
          {tags.length > 0 && (
            <ul className="tags" aria-label="Added symptoms">
              {tags.map((tag, index) => (
                <li key={index}>
                  <button type="button" aria-label={`Remove ${tag}`} onClick={() => {
                    setTags(tags.filter((_, position) => position !== index));
                    setState({ status: 'idle' });
                  }}>{tag} ×</button>
                </li>
              ))}
            </ul>
          )}
          <button type="submit" className="primary">Analyze symptoms</button>
        </fieldset>
      </form>
      <div className="preview-feedback" role="status" aria-live="polite">
        {loading && <p>Analyzing symptoms…</p>}
        {state.status === 'done' && !state.result.emergency && (
          state.result.conditions.length > 0
            ? <>
                <h3>Model output</h3>
                <ol>{state.result.conditions.map(({ name }, index) => <li key={index}>{name}</li>)}</ol>
              </>
            : <p>The model found no matching terms in this example.</p>
        )}
      </div>
      {state.status === 'error' && <p role="alert">{state.message}</p>}
      {state.result?.emergency && <p role="alert">Emergency language detected in this example.</p>}
    </section>
  );
}

export default function App() {
  const [page, setPage] = useState(currentPage);
  useEffect(() => {
    const syncPage = () => setPage(currentPage());
    window.addEventListener('hashchange', syncPage);
    return () => window.removeEventListener('hashchange', syncPage);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={event => {
        event.preventDefault();
        document.getElementById('main-content').focus();
      }}>Skip to content</a>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand" href="#home"><span className="brand-mark" aria-hidden="true">+</span> MedMitra</a>
          <nav aria-label="Main navigation">
            {pages.map(({ id, label }) => (
              <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
        </div>
      </header>
      <main id="main-content" className="shell" tabIndex={-1}>
        {page === 'home' && (
          <>
            <section className="hero">
              <div className="hero-copy">
                <h1>Find care and prepare for your next visit</h1>
                <p>Get ready to talk with a healthcare professional or look for a nearby pharmacy.</p>
                <a className="primary" href="#visit">Prepare for a visit <span aria-hidden="true">↗</span></a>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="depth-mark"><span></span></div>
              </div>
            </section>
            <div className="care-grid">
              <section className="card">
                <span className="card-mark" aria-hidden="true">+</span>
                <h2>Find a nearby pharmacy</h2>
                <p>Search Google Maps for pharmacy locations and opening hours.</p>
                <a href={PHARMACY_URL}>Search on Google Maps</a>
              </section>
              <section className="card emergency">
                <span className="card-mark" aria-hidden="true">!</span>
                <h2>Emergency help</h2>
                <p>If you may be experiencing an emergency, contact your local emergency services now.</p>
              </section>
            </div>
            {(import.meta.env.DEV || import.meta.env.MODE === 'test') && isLocalPreview()
              ? <Preview />
              : <p className="availability">Online symptom analysis is currently unavailable.</p>}
          </>
        )}
        {page === 'care' && (
          <>
            <h1>Find care</h1>
            <div className="care-grid">
              <section className="card">
                <span className="card-mark" aria-hidden="true">+</span>
                <h2>Nearby pharmacies</h2>
                <p>Confirm opening hours and availability directly with the pharmacy.</p>
                <a className="primary" href={PHARMACY_URL}>Search on Google Maps</a>
              </section>
              <section className="card emergency">
                <span className="card-mark" aria-hidden="true">!</span>
                <h2>Emergency help</h2>
                <p>If you may be experiencing an emergency, contact your local emergency services now.</p>
              </section>
            </div>
          </>
        )}
        {page === 'visit' && (
          <>
            <h1>Prepare for a visit</h1>
            <section className="card visit">
              <h2>What to bring</h2>
              <ul>
                <li>A note about what you have noticed and when it started.</li>
                <li>A list of medicines, supplements, and known allergies.</li>
                <li>Any relevant test results and the questions you want to ask.</li>
              </ul>
            </section>
          </>
        )}
      </main>
    </>
  );
}
