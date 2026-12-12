import { dbFailure, getDb } from '@/lib/db';
import { mailTransport } from '@/lib/mail';
import { pushConfigured } from '@/lib/push';

/**
 * The front door of a deployment that mostly has no front door.
 *
 * It exists so that a person who types the API origin into a browser gets an
 * honest page instead of a 404, and so that an operator can see at a glance
 * whether the database, the mail key and the push keys are actually live.
 * Nothing here is indexed.
 */
export const dynamic = 'force-dynamic';

async function health() {
  try {
    const db = getDb();
    await db.get('SELECT 1 AS ok');
    return db.driver;
  } catch {
    // The code, not the hostnames: `28P01` says the password is wrong without
    // telling a stranger which database this is.
    const code = dbFailure()?.code;
    return code ? `unreachable \u00b7 ${code}` : 'unreachable';
  }
}

export default async function Home() {
  const driver = await health();
  const rows: Array<[string, string]> = [
    ['Database', driver.startsWith('unreachable') ? driver : `${driver} · connected`],
    ['Mail', mailTransport() === 'resend' ? 'Resend' : 'not configured (messages are logged)'],
    ['Push', pushConfigured() ? 'VAPID keys present' : 'not configured'],
    ['Worker', process.env.CRON_SECRET ? 'secret set' : 'no secret — /api/cron/reminders is closed'],
  ];

  return (
    <main style={{ maxWidth: '38rem', margin: '12vh auto', padding: '0 1.5rem' }}>
      <p style={{ letterSpacing: '.16em', font: '600 11px/1 system-ui', color: '#7C2B16', margin: 0 }}>
        MARK THE DATE
      </p>
      <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.4rem)', margin: '.5rem 0 1rem' }}>
        This is the server, not the calendar.
      </h1>
      <p style={{ color: '#6B5750' }}>
        The app is at <a href="https://mtd.name.ng/" style={{ color: '#7C2B16' }}>mtd.name.ng</a>. This
        deployment holds three things: sessions, a vault it cannot decrypt, and the times a reminder is
        due.
      </p>

      <table style={{ width: '100%', borderCollapse: 'collapse', margin: '2rem 0', fontSize: '.95rem' }}>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th
                scope="row"
                style={{
                  textAlign: 'left',
                  padding: '.55rem 0',
                  borderBottom: '1px solid #E3D2C5',
                  font: '600 .72rem/1.4 system-ui',
                  letterSpacing: '.1em',
                  textTransform: 'uppercase',
                  color: '#6B5750',
                  width: '38%',
                }}
              >
                {label}
              </th>
              <td style={{ padding: '.55rem 0', borderBottom: '1px solid #E3D2C5' }}>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p style={{ color: '#6B5750', fontSize: '.95rem' }}>
        The review console lives at <a href="/admin" style={{ color: '#7C2B16' }}>/admin</a> and opens
        only for the owner of the catalogue.
      </p>
    </main>
  );
}
