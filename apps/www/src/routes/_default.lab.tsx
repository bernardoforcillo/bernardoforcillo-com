import { PageHeader } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import { FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { pageHead } from '~/lib/seo';

export const Route = createFileRoute('/_default/lab')({
  head: () =>
    pageHead({
      title: 'Lab',
      description: 'Interactive engineering experiments.',
      path: '/lab',
    }),
  component: LabPage,
});

const panel = 'space-y-4 rounded-[28px] bg-white p-6 sm:p-8';
const field =
  'w-full rounded-xl border border-deep-blue-300 bg-white p-3 text-deep-blue-900';
const checks = [
  'Maintain a component inventory',
  'Document product risks',
  'Establish a vulnerability reporting process',
  'Plan security updates',
  'Record evidence for each release',
];

function LabPage() {
  const [sbom, setSbom] = useState('');
  const [done, setDone] = useState<string[]>([]);
  const [route, setRoute] = useState('/users/42');
  const [nodes, setNodes] = useState(3);
  const [failed, setFailed] = useState(0);
  let components: string[] = [];
  let dependencies: string[] = [];
  let message =
    'Paste a CycloneDX or SPDX JSON document to inspect component names.';
  if (sbom.trim()) {
    try {
      const data = JSON.parse(sbom);
      const entries = data?.components ?? data?.packages;
      if (!Array.isArray(entries)) throw new Error('Unsupported document');
      components = entries.map((entry) =>
        typeof entry?.name === 'string' ? entry.name : '(unnamed)',
      );
      const names = new Map<string, string>(
        entries.flatMap((entry) => {
          const id = entry?.['bom-ref'] ?? entry?.SPDXID;
          return typeof id === 'string' && typeof entry?.name === 'string'
            ? [[id, entry.name]]
            : [];
        }),
      );
      const edges: [string, string][] = [];
      if (Array.isArray(data.dependencies)) {
        for (const dependency of data.dependencies) {
          if (
            typeof dependency?.ref !== 'string' ||
            !Array.isArray(dependency.dependsOn)
          )
            continue;
          for (const target of dependency.dependsOn) {
            if (typeof target === 'string')
              edges.push([dependency.ref, target]);
          }
        }
      }
      if (Array.isArray(data.relationships)) {
        for (const relationship of data.relationships) {
          if (
            relationship?.relationshipType === 'DEPENDS_ON' &&
            typeof relationship.spdxElementId === 'string' &&
            typeof relationship.relatedSpdxElement === 'string'
          ) {
            edges.push([
              relationship.spdxElementId,
              relationship.relatedSpdxElement,
            ]);
          }
        }
      }
      dependencies = [
        ...new Set(
          edges.map(
            ([from, to]) =>
              `${names.get(from) ?? from} → ${names.get(to) ?? to}`,
          ),
        ),
      ];
      message = `${components.length} components`;
    } catch {
      message = 'Enter valid CycloneDX or SPDX JSON.';
    }
  }
  const majority = Math.floor(nodes / 2) + 1;
  return (
    <>
      <PageHeader
        icon={<FlaskConical className='size-7' />}
        title='Lab'
        description='Small experiments in the engineering problems I work on.'
      />
      <div className='mx-4 grid gap-6 pb-12 sm:mx-10'>
        <section className={`${panel} ph-no-capture rr-block`}>
          <h2 className='text-2xl font-semibold'>SBOM explorer</h2>
          <p>Inspect component names locally in your browser.</p>
          <label className='grid gap-2 text-sm'>
            SBOM JSON
            <textarea
              className={`${field} ph-no-capture ph-mask`}
              rows={5}
              value={sbom}
              onChange={(event) => setSbom(event.target.value)}
            />
          </label>
          <output>{message}</output>
          <ul className='max-h-60 overflow-auto list-disc pl-5'>
            {[...new Set(components)].map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          {dependencies.length > 0 && (
            <div>
              <h3 className='text-sm font-semibold'>
                Dependency relationships
              </h3>
              <ul className='mt-2 max-h-60 overflow-auto space-y-2'>
                {dependencies.map((edge) => (
                  <li
                    key={edge}
                    className='rounded-lg bg-deep-blue-100 p-2 text-sm'
                  >
                    {edge}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link
            to='/projects/$projectSlug'
            params={{ projectSlug: 'ward' }}
            className='text-azure-radiance-700 underline'
          >
            Explore Ward
          </Link>
        </section>
        <section className={panel}>
          <h2 className='text-2xl font-semibold'>CRA preparation checklist</h2>
          <p>
            Track foundational engineering activities. This checklist is
            educational and does not determine legal conformity.
          </p>
          {checks.map((check) => (
            <label key={check} className='flex items-center gap-3'>
              <input
                type='checkbox'
                checked={done.includes(check)}
                onChange={(event) =>
                  setDone(
                    event.target.checked
                      ? [...done, check]
                      : done.filter((item) => item !== check),
                  )
                }
              />
              {check}
            </label>
          ))}
          <progress
            className='w-full'
            value={done.length}
            max={checks.length}
            aria-label='Completed activities'
          />
          <output>
            {done.length} of {checks.length} activities completed
          </output>
        </section>
        <section className={panel}>
          <h2 className='text-2xl font-semibold'>Quorum simulator</h2>
          <p>Explore majority availability with a fixed set of replicas.</p>
          <label className='grid gap-2'>
            Replicas: {nodes}
            <input
              type='range'
              min={1}
              max={9}
              value={nodes}
              onChange={(event) => {
                const count = Number(event.target.value);
                setNodes(count);
                setFailed(Math.min(failed, count));
              }}
            />
          </label>
          <label className='grid gap-2'>
            Unavailable replicas: {failed}
            <input
              type='range'
              min={0}
              max={nodes}
              value={failed}
              onChange={(event) => setFailed(Number(event.target.value))}
            />
          </label>
          <div className='flex flex-wrap gap-2' aria-hidden='true'>
            {Array.from({ length: nodes }, (_, index) => index + 1).map(
              (replica) => (
                <span
                  key={replica}
                  className={`rounded-lg border border-deep-blue-300 px-3 py-2 ${
                    replica <= nodes - failed
                      ? 'bg-deep-blue-900 text-white'
                      : 'bg-deep-blue-100 text-deep-blue-700'
                  }`}
                >
                  {replica}
                </span>
              ),
            )}
          </div>
          <output>
            {nodes - failed} available, {majority} required.{' '}
            {nodes - failed >= majority
              ? 'Majority available.'
              : 'Majority unavailable.'}
          </output>
        </section>
        <section className={panel}>
          <h2 className='text-2xl font-semibold'>Routing playground</h2>
          <p>
            Explore a simplified parameterized route, inspired by Amaro's HTTP
            routing.
          </p>
          <label className='grid gap-2 text-sm'>
            Request path
            <input
              className={field}
              value={route}
              onChange={(event) => setRoute(event.target.value)}
            />
          </label>
          <output className='font-mono text-sm'>
            {/^\/users\/[^/]+$/.test(route)
              ? `200 /users/:id — id = ${route.split('/')[2]}`
              : '404 — no matching route'}
          </output>
          <Link
            to='/projects/$projectSlug'
            params={{ projectSlug: 'amaro' }}
            className='text-azure-radiance-700 underline'
          >
            Explore Amaro
          </Link>
        </section>
      </div>
    </>
  );
}
