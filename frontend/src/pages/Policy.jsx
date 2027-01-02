import { Link } from 'react-router-dom';
import { SiteHeader } from '../components/Frame';
import './policy.css';

const terms = [
  ['Your account', 'Use an account you control. Keep sign-in details private and provide accurate profile information. Recruiter access requires approval. Selecting Recruiter during registration does not grant access. Request approval in Hiring & access.'],
  ['Your work', 'Only submit material you have permission to use. Keep passwords, confidential employer information and other people’s personal data out of uploads. You keep ownership of your work and allow Career Intelligence to process it for the features you choose.'],
  ['Job listings', 'Availability can change. Verify the role and employer on the original site before you apply. Saving a listing and changing its stage only update your private tracker. The original site sets its own terms.'],
  ['Research and assessments', 'Reports use supplied text, sampled files, practice answers and public sources. Sources may be incomplete or out of date. Check references before relying on a finding. A score does not guarantee an interview or establish who wrote code.'],
  ['Recruiter responsibilities', 'Use an invitation only for the stated hiring purpose. Review evidence with the candidate, provide reasonable accommodations and make decisions with human oversight. Do not rank or reject someone solely from a score or missing evidence. Do not redistribute project snapshots or use them after consent ends.'],
  ['Acceptable use', 'Do not impersonate others, send unsolicited bulk invitations, bypass access controls or upload harmful content. Access may be restricted for abuse. Applicable employment and privacy obligations still apply.'],
];
const privacyNotes = [
  ['Account and sessions', 'We use your name, email, career stage, chosen role and sign-in information to provide your workspace. Social sign-in uses a provider identifier and verified email. Session cookies and browser storage keep you signed in. Sign out on shared devices.'],
  ['Job search and research', 'Imported spreadsheets are parsed in your browser. Imports stay in the tab. Checking a study day or continuing to Job Match keeps a draft in this tab for 30 minutes. Saving a job sends its title, company, location and link to your account. Stages and follow-up dates stay private. Remove saved jobs in Applications. Research may send a company, title, location or organization to public source providers.'],
  ['Project and assessment data', 'GitHub analysis samples repository evidence. Résumé text is extracted in the browser and submitted for analysis. Results can include scores, selected skills and project records. Profile links can show other signed-in candidates your highlights. Clear scan history and assessment results in Settings.'],
  ['Invitation consent', 'An invitation identifies an account and a role. Sharing creates a separate snapshot for that recruiter. Access expires 30 days after invitation. You can withdraw earlier in Hiring & access. Clearing a scan alone does not withdraw a snapshot. Interview prompts and notes remain restricted to the reviewer.'],
  ['Your controls', 'Use the tracker to remove individual jobs, Settings to clear supported records and Hiring & access to manage sharing. Account data may remain until removed. Clearing browser data removes local drafts and imports, but does not remove server records.'],
];
export default function Policy({privacy}) {
  const sections = privacy ? privacyNotes : terms;
  return <div className="policyV2">
    <SiteHeader/>
    <main>
      <nav aria-label="Policies"><Link aria-current={!privacy ? 'page' : undefined} to="/terms">Terms of use</Link>
        <Link aria-current={privacy ? 'page' : undefined} to="/privacy">Privacy notice</Link></nav>
      <div className="policyBody"><h1>{privacy ? 'How your data is used' : 'Terms of use'}</h1>
      <p>Career Intelligence · Version 2.0 · Preview</p>
      <div className="policyGrid"><aside><strong>On this page</strong>
        {sections.map(([title],i) => <a key={title} href={'#part-'+i}>{title}</a>)}
      </aside><div>
      {sections.map(([title,body],i) => <section key={title} id={'part-'+i}><h2>{title}</h2><p>{body}</p></section>)}
      <Link to="/">Return home</Link></div></div></div>
    </main>
  </div>;
}
