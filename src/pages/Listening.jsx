import { Music } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { EmptyState } from '../components/States.jsx';

/** Listening: songs with their Lebanese text and Persian meaning will live here. */
export default function Listening() {
  return (
    <Page>
      <TopBar back="/" title="شنیدن" subtitle="آهنگ‌ها" />
      <EmptyState icon={Music} title="آهنگ‌ها به‌زودی می‌آیند." text="این‌جا آهنگ‌های لبنانی را با متن و معنی فارسی گوش می‌دهی." />
    </Page>
  );
}
