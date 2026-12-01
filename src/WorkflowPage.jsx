import { Link } from 'react-router-dom'
import './App.css'

export default function WorkflowPage() {
  return (
    <div className="app">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-square" aria-hidden="true" />
            <span>Jack Wong</span>
          </Link>
          <div className="resume-actions">
            <Link to="/" className="btn btn-ghost">
              Back to home
            </Link>
          </div>
        </div>
      </header>

      <main className="section-band">
        <div className="container">
          <div className="resume-page-head" style={{ marginBottom: '2.5rem' }}>
            <h1 style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', lineHeight: '1.1' }}>Automated Jira Ticket Pipeline</h1>
          </div>
          
          <h2 style={{ color: 'var(--accent-red)', fontStyle: 'italic', fontWeight: 'bold', marginBottom: '1rem', fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>Unfortunately my code and any pictures of it is still property of Ross Video as an internal tool, although I am free to describe it.</h2>

          <div className="workflow-content" style={{ color: 'var(--ink-muted)', lineHeight: '1.7' }}>
            <section style={{ marginBottom: '3rem' }}>
              <h2 style={{ color: 'var(--ink-primary)', marginBottom: '1rem', fontSize: '1.75rem', fontFamily: 'var(--font-display)' }}>Summary</h2>
              <p style={{ marginBottom: '1rem' }}>
                This project is a pipeline that takes Jira tickets for Ross Video's broadcast products (the Cheetah switcher and XPression graphics) and moves each one from triage to a reviewed, tested fix. It runs inside Switchblade, Ross's internal desktop hub for developer tooling and plugins.
              </p>
              <p>
                AI agents do the legwork: they read the ticket, plan, write code, build and test. People make every call that matters. They approve the plan, answer questions, accept the behaviour, sign off on code review and decide what ships. Agents have to back up their claims with evidence. When they can't, the system says so and hands the ticket to a person instead of guessing.
              </p>
            </section>
            <section style={{ marginBottom: '3rem' }}>
              <h2 style={{ color: 'var(--ink-primary)', marginBottom: '1.25rem', fontSize: '1.75rem', fontFamily: 'var(--font-display)' }}>What Was Built</h2>
              
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ color: 'var(--accent-red)', fontSize: '1.25rem', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>Automated Workflow plugin</h3>
                <p style={{ marginBottom: '1rem' }}>
                  This is the orchestration layer. You paste in Jira keys or an epic, and each ticket becomes a card on a board with its own isolated workspace.
                </p>
                <p style={{ marginBottom: '0.5rem', fontWeight: '600', color: 'var(--ink-primary)' }}>Stages:</p>
                <p style={{ fontStyle: 'italic', marginBottom: '1rem' }}>
                  intake → triage → (planning) → clarifying → implementing → building → testing → functional review → AI review → dev review → Review Board → ship → done
                </p>
                
                <ul style={{ listStyle: 'none', paddingLeft: 0, marginBottom: '1.5rem' }}>
                  <li style={{ marginBottom: '0.75rem' }}>
                    <strong style={{ color: 'var(--ink-primary)' }}>Conductor:</strong> Each ticket gets one. It triages the ticket, decides if planning is needed, writes instructions, raises questions and routes the ticket.
                  </li>
                  <li style={{ marginBottom: '0.75rem' }}>
                    <strong style={{ color: 'var(--ink-primary)' }}>Stage agents:</strong> Implementing, building and testing each have their own. They can only report a verdict. The pipeline moves the card based on it.
                  </li>
                  <li style={{ marginBottom: '0.75rem' }}>
                    <strong style={{ color: 'var(--ink-primary)' }}>Epic triage agent:</strong> For an epic, a separate agent orders the child tickets. Foundations, Jira blockers and risky items go first, and a child can be held until a sibling it depends on has shipped.
                  </li>
                </ul>

                <p style={{ marginBottom: '1rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Parallel work and the conflict queue:</strong> Tickets run side by side in separate workspaces. Each Conductor can see the rest of the board and declares which tickets it must not run alongside. A conflicting ticket waits before implementing until the other one leaves implementing, building and testing.
                </p>

                <h4 style={{ color: 'var(--ink-primary)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>Supporting pieces:</h4>
                <ul style={{ paddingLeft: '1.25rem', marginBottom: '1.5rem' }}>
                  <li>A question system that tags each question as blocking, assumed or self-resolved</li>
                  <li>Caps on failed builds, failed tests and returns to implementing</li>
                  <li>Timers for wall time, agent time and waiting time</li>
                  <li>Per-ticket agent logs</li>
                  <li>Automatic agent resume after restarts</li>
                </ul>
              </div>

              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ color: 'var(--accent-red)', fontSize: '1.25rem', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>Switchblade Autofix plugin</h3>
                <p style={{ marginBottom: '1rem' }}>
                  Autofix handles a single ticket on its own. It claims the ticket, diagnoses it, fixes it, builds, tests, and reports back to Jira. The report is a markdown file attached to the ticket, along with the patch files, an outcome label and a status change.
                </p>
                <p style={{ marginBottom: '0.5rem', fontWeight: '600', color: 'var(--ink-primary)' }}>Three honest endings besides "fixed":</p>
                <ul style={{ paddingLeft: '1.25rem' }}>
                  <li><strong style={{ color: 'var(--ink-primary)' }}>Needs input:</strong> it has a question.</li>
                  <li><strong style={{ color: 'var(--ink-primary)' }}>Needs verification:</strong> a fix exists, but nothing on this machine can prove it works.</li>
                  <li><strong style={{ color: 'var(--ink-primary)' }}>Unfixable here:</strong> the fault isn't in any source code it has.</li>
                </ul>
              </div>

              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ color: 'var(--accent-red)', fontSize: '1.25rem', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>Verification tooling</h3>
                <p style={{ marginBottom: '1rem' }}>
                  Agents check their work with tools that observe real behaviour. A passing build doesn't count.
                </p>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem', border: '1px solid var(--border-hairline)' }}>
                    <thead>
                      <tr style={{ backgroundColor: 'var(--bg-surface)', textAlign: 'left' }}>
                        <th style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)', color: 'var(--ink-primary)' }}>Area</th>
                        <th style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)', color: 'var(--ink-primary)' }}>Tooling</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Cheetah switcher</td>
                        <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>OGP parameter reads and writes, a simulator with restart and logs, RossTalk command sending and validation</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>DashBoard</td>
                        <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>A harness that drives the DashBoard control app</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>XPression output</td>
                        <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>NDI Output Probe: snapshots, pixel region sampling, comparison against saved golden images, clip recording</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Tally</td>
                        <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>A TSL UMD tally receiver</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h3 style={{ color: 'var(--accent-red)', fontSize: '1.25rem', marginBottom: '0.75rem', fontFamily: 'var(--font-display)' }}>Remote execution</h3>
                <p>
                  Agents run on whichever machine owns the ticket's workspace, such as a Linux build host under WSL. A small runner gets copied to that host and is driven through the remote-agents plugin.
                </p>
              </div>
            </section>
            <section style={{ marginBottom: '3rem' }}>
              <h2 style={{ color: 'var(--ink-primary)', marginBottom: '1.25rem', fontSize: '1.75rem', fontFamily: 'var(--font-display)' }}>How Responsible AI Practices Were Followed</h2>
              
              <ol style={{ paddingLeft: '1.25rem' }}>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>People control every consequential decision.</strong>
                  <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
                    <li style={{ marginBottom: '0.35rem' }}>Clarifying, functional review, dev review and Review Board all stop until a person approves. The Conductor can't leave those stages, and it can't route straight to ship or Review Board.</li>
                    <li style={{ marginBottom: '0.35rem' }}>Stage agents can't route at all. Routing needs a per-ticket token that only appears in that ticket's Conductor brief, so no other agent or chat can move a ticket.</li>
                    <li>Only a person can take a ticket out of parked. Answering a question doesn't release it either. A person still has to approve.</li>
                  </ul>
                </li>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Evidence over assertion.</strong>
                  <p style={{ marginTop: '0.5rem' }}>A successful build is never treated as proof. A switcher command returning OK only means the message was accepted, so anything visible on air gets checked at the pixel level with the Output Probe. Test agents record what they observed, and reviewers see it.</p>
                </li>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Honesty about limits.</strong>
                  <p style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>The autofix rules split two cases apart:</p>
                  <ul style={{ paddingLeft: '1.25rem', marginBottom: '0.5rem' }}>
                    <li style={{ marginBottom: '0.35rem' }}><strong style={{ color: 'var(--ink-primary)' }}>Untestable:</strong> the thing that would prove the fix doesn't exist on this machine (a licence server, a third-party device, a physical touch panel).</li>
                    <li><strong style={{ color: 'var(--ink-primary)' }}>Failed:</strong> the agent didn't manage it. The simulator wouldn't start, or a tool errored.</li>
                  </ul>
                  <p>Only the first can be reported as untestable. Unfixable works the same way. It covers faults in machine images, vendor code or hardware, and it is never a way out of a hard ticket. Both endings hand off to a person with what was verified, exactly which resource is missing, and how to verify by hand. Untestable fixes never get labelled as passed. A fix marked tested that nobody ran is worse than one marked unverified.</p>
                </li>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>No change just to show something.</strong>
                  <p style={{ marginTop: '0.5rem' }}>A run that changes nothing and explains why counts as a good outcome. A plausible but unrelated edit is treated as worse than no edit.</p>
                </li>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Bounded autonomy.</strong>
                  <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
                    <li style={{ marginBottom: '0.35rem' }}>Caps on build failures and returns to implementing stop an agent from looping on a fix that never converges.</li>
                    <li style={{ marginBottom: '0.35rem' }}>After a restart, an agent that stopped without reporting waits for a person to press Retry. It isn't restarted forever.</li>
                    <li>Agents only run commands for a ticket inside that ticket's workspace.</li>
                  </ul>
                </li>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Agents don't write to Jira.</strong>
                  <p style={{ marginTop: '0.5rem' }}>A guard hook blocks agents from commenting on, transitioning or editing tickets. Every Jira write goes through the plugin, in a known format, at a known point. Questions are asked and answered in the panel.</p>
                </li>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Traceability.</strong>
                  <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
                    <li style={{ marginBottom: '0.35rem' }}>Every ticket keeps a full history, mirrored as workflow.json in its workspace.</li>
                    <li style={{ marginBottom: '0.35rem' }}>Every decision made in clarifying goes into each later agent's brief and into clarifications.md.</li>
                    <li style={{ marginBottom: '0.35rem' }}>Each Conductor-declared conflict records its reason and which Conductor declared it.</li>
                    <li>Each report states the outcome, the reason, tokens and agent time spent, the diagnosis and the test result.</li>
                  </ul>
                </li>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Care with credentials and data.</strong>
                  <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
                    <li style={{ marginBottom: '0.35rem' }}>Secrets stay on the hub. API tokens never leave the plugin process, and the panel only shows whether a secret is set.</li>
                    <li style={{ marginBottom: '0.35rem' }}>When a test report had to be posted using the plugin's Jira token, the upload ran on the hub so the token never showed up in any output. A temporary file holding the token was briefly left behind. It was deleted right away and the leak was reported.</li>
                    <li>The sample report used obvious placeholder text so nobody would mistake it for a real result on a live ticket.</li>
                  </ul>
                </li>
                <li style={{ marginBottom: '1.5rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Asking before risky actions.</strong>
                  <p style={{ marginTop: '0.5rem' }}>Killing processes, restarting the desktop app and choosing between fixes were put to the user first. When a cleanup step got blocked as too destructive, a non-destructive route was found instead of overriding the block.</p>
                </li>

              </ol>
            </section>

            <section style={{ marginBottom: '3rem' }}>
              <h2 style={{ color: 'var(--ink-primary)', marginBottom: '1.25rem', fontSize: '1.75rem', fontFamily: 'var(--font-display)' }}>Key Design Choices</h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid var(--border-hairline)' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'var(--bg-surface)', textAlign: 'left' }}>
                      <th style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)', color: 'var(--ink-primary)' }}>Choice</th>
                      <th style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)', color: 'var(--ink-primary)' }}>Why</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>One Conductor per ticket, plus separate stage agents</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Each agent has a narrow job and a short brief. Splitting "decide where it goes" from "do the work" means a worker can't push its own work forward.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Agents report verdicts, the pipeline moves the card</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>State changes are deterministic and auditable. Nobody has to trust an agent's judgement on routing.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Resume the existing chat when a ticket returns to a stage</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>The agent keeps what it learned. A fresh one would repeat the investigation and burn the budget again.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>One workspace per ticket</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Tickets run in parallel without colliding on builds, branches or simulator ports.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>The Conductor declares conflicts, and only a running ticket can make another wait</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>The agent that read the ticket is best placed to judge overlap. Since a ticket only waits on one that is running, two tickets can never wait on each other. Releases go longest-waiting first, so nothing starves.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Hold a ticket after clarifying approval, release it once the other leaves implementing, building and testing</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Waiting happens before work starts, so nothing is left half-done. Releasing early avoids blocking on a review that could take days.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Questions tagged blocking, assumed or self-resolved</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Only blocking questions stop the ticket. Assumptions are still recorded so a reviewer can challenge them.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>Reports as markdown attachments, not comments</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>They read better and don't clutter the discussion. Each run used to read earlier reports from comments, so the next run now downloads the earlier report files and slots them into date order among the comments.</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>A lock file per agent in the runner</td>
                      <td style={{ padding: '0.75rem', border: '1px solid var(--border-hairline)' }}>It separates a run left behind by a crashed runner from one that's still live, so cleanup never cancels real work.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section style={{ marginBottom: '3rem' }}>
              <h2 style={{ color: 'var(--ink-primary)', marginBottom: '1.25rem', fontSize: '1.75rem', fontFamily: 'var(--font-display)' }}>What Was Learnt</h2>
              <ul style={{ paddingLeft: '1.25rem' }}>
                <li style={{ marginBottom: '1rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Infrastructure caused more trouble than the AI did.</strong> The hardest bugs had nothing to do with model behaviour. Duplicate plugin processes, runs that never finished, and startup races were the real challenges.
                </li>
                <li style={{ marginBottom: '1rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Check from the outside.</strong> Several fixes looked right in the logs and only held up after inspecting the processes, lock files and Jira itself. An install returning "starting" proved nothing until the process list and logs agreed.
                </li>
                <li style={{ marginBottom: '1rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Moving where data lives breaks readers you can't see.</strong> Switching comments to attachments looked like a formatting change. It would have quietly cut the next run off from its own earlier questions.
                </li>
                <li style={{ marginBottom: '1rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Fail loudly instead of retrying quietly.</strong> Retries were limited to failures that clear on their own. Retrying real errors would have hidden them and made them look like slowness.
                </li>
                <li style={{ marginBottom: '1rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Honesty rules for agents need a concrete test.</strong> Telling an agent "be honest" doesn't do much. This test did: could a colleague at this machine, with unlimited time and no extra hardware, verify it?
                </li>
                <li style={{ marginBottom: '1rem' }}>
                  <strong style={{ color: 'var(--ink-primary)' }}>Platform limits show up late.</strong> They only appeared at ship time: the hub's roughly 1 MB upload limit, Windows short paths breaking temp-file cleanup, and a Node build with no npm.
                </li>
                <li>
                  <strong style={{ color: 'var(--ink-primary)' }}>Some limits remain.</strong> Physical panels, licensing and third-party devices still can't be verified from a development machine. In those cases the system's job is a clean handoff, and it doesn't pretend otherwise.
                </li>
              </ul>
            </section>
          </div>
        </div>
      </main>



      <footer className="site-footer">
        <div className="container footer-inner">
          <p className="footer-name">Jack Wong</p>
          <div className="social-links">
            <a
              href="https://www.linkedin.com/in/jack-wong-29028b329/"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a
              href="https://github.com/jackcwong2007"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a href="mailto:jackcwong2007@gmail.com">
              jackcwong2007@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
