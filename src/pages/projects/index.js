import React from 'react';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import Layout from '@theme/Layout';
import {contributionAnchor, contributions, projectGroups} from '@site/src/projectCatalog.mjs';
import styles from './styles.module.css';

export default function ProjectsPage() {
  return (
    <Layout title="Projects" description="PowerShell modules, VS Code extensions, and projects Sam Erde contributes to.">
      <main className={styles.overview}>
        <h1>Projects</h1>
        {projectGroups.map(({type, label, destinationLabel, projects}) => (
          <section key={type} aria-labelledby={type}>
            <h2 id={type}>{label}</h2>
            <ul className={styles.cards} role="list">
              {projects.map(({name, description, destination, source}) => (
                <li key={name} className={styles.card}>
                  <h3>{name}</h3>
                  <p>{description}</p>
                  <div className={styles.links}>
                    <Link href={destination} aria-label={`${destinationLabel} for ${name}`}>
                      {destinationLabel}
                    </Link>
                    <Link href={source} aria-label={`${name} source on GitHub`}>Source on GitHub</Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section aria-labelledby={contributionAnchor}>
          <Heading as="h2" id={contributionAnchor}>Projects I Contribute To</Heading>
          <ul className={styles.cards} role="list">
            {contributions.map(({name, upstream, purpose, contribution, contributionUrl}) => (
              <li key={name} className={styles.card}>
                <h3>{name}</h3>
                <p>{purpose}</p>
                <p>{contribution}</p>
                <div className={styles.links}>
                  <Link href={upstream} aria-label={`${name} upstream repository`}>Upstream repository</Link>
                  <Link href={contributionUrl} aria-label={`${name} merged contribution`}>Merged contribution</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </Layout>
  );
}
