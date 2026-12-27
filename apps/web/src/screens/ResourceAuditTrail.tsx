import { Fragment, useState } from 'react';
import type { AuditEvent, InsuranceRecord } from '../data/model';
import { pathForRecord } from '../navigation';
import './ResourceAuditTrail.css';

const dateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kuala_Lumpur',
});

export function ResourceAuditTrail({
  events,
  records,
  onViewRecord,
  headingLevel: Heading = 'h2',
}: {
  events: AuditEvent[];
  records: InsuranceRecord[];
  onViewRecord: (record: InsuranceRecord) => void;
  headingLevel?: 'h2' | 'h3';
}) {
  const [expanded, setExpanded] = useState<string[]>([]);

  function toggle(id: string) {
    setExpanded((previous) =>
      previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id],
    );
  }

  function displayValue(value: string | null) {
    if (!value) return '—';
    const record = records.find((item) => item.id === value);
    return record?.name ?? value;
  }

  return (
    <section className="section-heading resource-audit">
      <Heading>Audit trail</Heading>
      <div className="q-table-scroll">
        <table className="q-table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">User</th>
              <th scope="col">Event</th>
            </tr>
          </thead>
          <tbody>
            {!events.length && (
              <tr>
                <td colSpan={3}>No audit events recorded.</td>
              </tr>
            )}
            {[...events].reverse().map((event) => {
              const hasDetails = Boolean(
                event.changes?.length || event.details || event.linkedResourceId,
              );
              const isOpen = expanded.includes(event.id);
              const linked = records.find((record) => record.id === event.linkedResourceId);
              const user = records.find(
                (record) => record.kind === 'users' && record.id === event.userId,
              );
              const timestamp = new Date(event.date);
              return (
                <Fragment key={event.id}>
                  <tr
                    className={hasDetails ? 'audit-expandable' : undefined}
                    onClick={hasDetails ? () => toggle(event.id) : undefined}
                  >
                    <td>{Number.isNaN(timestamp.getTime()) ? '—' : dateTime.format(timestamp)}</td>
                    <td>{user?.name ?? event.userId}</td>
                    <td>
                      {hasDetails ? (
                        <button
                          className="q-link-button audit-toggle"
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={'audit-' + event.id}
                          onClick={(click) => {
                            click.stopPropagation();
                            toggle(event.id);
                          }}
                        >
                          <span aria-hidden="true">{isOpen ? '▾' : '▸'}</span> {event.event}
                        </button>
                      ) : (
                        event.event
                      )}
                    </td>
                  </tr>
                  {hasDetails && (
                    <tr id={'audit-' + event.id} hidden={!isOpen}>
                      <td colSpan={3} className="audit-detail">
                        {event.changes?.length ? (
                          <table className="q-table">
                            <thead>
                              <tr>
                                <th scope="col">Field</th>
                                <th scope="col">Previous value</th>
                                <th scope="col">New value</th>
                              </tr>
                            </thead>
                            <tbody>
                              {event.changes.map((change) => (
                                <tr key={change.field}>
                                  <th scope="row">{change.field}</th>
                                  <td>{displayValue(change.old)}</td>
                                  <td>{displayValue(change.new)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : null}
                        {event.details && <p className="audit-text">{event.details}</p>}
                        {linked && (
                          <a
                            href={pathForRecord(linked)}
                            onClick={(click) => {
                              if (
                                click.button ||
                                click.metaKey ||
                                click.ctrlKey ||
                                click.shiftKey ||
                                click.altKey
                              )
                                return;
                              click.preventDefault();
                              onViewRecord(linked);
                            }}
                          >
                            {linked.name} · {linked.reference}
                          </a>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
