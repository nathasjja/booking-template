import { Link } from 'react-router-dom';
import { Empty } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <section className="wrap" style={{ paddingTop: 'var(--space-12)' }}>
      <Empty title="This page drifted away." action={<Link className="btn btn-primary btn-sm" to="/">Go home</Link>}>
        Let's get you back somewhere calm.
      </Empty>
    </section>
  );
}
