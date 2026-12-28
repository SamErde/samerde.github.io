export const projectsPath = '/projects/';
export const contributionAnchor = 'contributions';

export const projects = [
  {
    name: 'DLLPickle',
    type: 'powershell-module',
    description: 'Get PowerShell sessions unstuck when modules for Microsoft services load conflicting dependency versions.',
    destination: 'https://day3bits.com/DLLPickle/',
    source: 'https://github.com/SamErde/DLLPickle',
    order: 20,
    showOnHomepage: true,
  },
  {
    name: 'TheCleaners',
    type: 'powershell-module',
    description: 'Reclaim disk space on Windows servers by cleaning up stale files, logs, and other common sources of clutter.',
    destination: 'https://day3bits.com/TheCleaners/',
    source: 'https://github.com/SamErde/TheCleaners',
    order: 20,
    showOnHomepage: true,
  },
  {
    name: 'PSPreworkout',
    type: 'powershell-module',
    description: 'Optimize your PowerShell environment with helpful functions and configuration that works your way.',
    destination: 'https://day3bits.com/PSPreworkout/',
    source: 'https://github.com/SamErde/PSPreworkout',
    order: 10,
    showOnHomepage: true,
  },
  {
    name: 'Personas',
    type: 'vscode-extension',
    description: 'Manage VS Code profiles and their extensions, edit PowerShell profiles, and see the active Git identity.',
    destination: 'https://marketplace.visualstudio.com/items?itemName=SamErde.personas',
    source: 'https://github.com/SamErde/Personas',
    order: 40,
    showOnHomepage: true,
  },
  {
    name: 'PowerShell Preworkout (PSPreworkout) Extension Pack',
    type: 'vscode-extension',
    description: 'A pack of Visual Studio Code extensions to optimize your work on PowerShell projects and documentation.',
    destination: 'https://marketplace.visualstudio.com/items?itemName=SamErde.pspreworkout-powershell-extensions-pack',
    source: 'https://github.com/SamErde/PSPreworkout-VSCode-Extension-Pack',
    order: 50,
    showOnHomepage: true,
  },
  {
    name: 'PowerShell Script Repository',
    type: 'powershell-module',
    description: 'A repository of useful PowerShell scripts for various tasks and automation scenarios.',
    destination: 'https://github.com/SamErde/PowerShell',
    source: 'https://github.com/SamErde/PowerShell',
    order: 60,
    showOnHomepage: true,
  },
].sort((left, right) => left.order - right.order);

const projectTypes = [
  {type: 'powershell-module', label: 'PowerShell Modules', destinationLabel: 'Project site'},
  {type: 'vscode-extension', label: 'VS Code Extensions', destinationLabel: 'VS Code Marketplace'},
];

export const projectGroups = projectTypes
  .map((group) => ({
    ...group,
    projects: projects.filter((project) => project.type === group.type),
  }))
  .filter((group) => group.projects.length > 0);

export const homepageProjects = projects.filter((project) => project.showOnHomepage);

export const contributions = [
  {
    name: 'Maester',
    upstream: 'https://github.com/maester365/maester',
    purpose: 'Automates tests for Microsoft cloud security configuration.',
    //contribution: 'Added Azure DevOps as a service option for Connect-Maester.',
    //contributionUrl: 'https://github.com/maester365/maester/pull/2741',
  },
  {
    name: 'Locksmith',
    upstream: 'https://github.com/jakehildreth/Locksmith',
    purpose: 'Finds and helps fix misconfigurations in Active Directory Certificate Services.',
    //contribution: 'Fixed how Locksmith records whether a certificate template is enabled.',
    //contributionUrl: 'https://github.com/jakehildreth/Locksmith/pull/273',
  },
  {
    name: 'BlueTuxedo',
    upstream: 'https://github.com/jakehildreth/BlueTuxedo',
    purpose: 'Finds and helps fix misconfigurations in Active Directory-integrated DNS.',
    //contribution: 'Added an option to exclude a DNS server from checks.',
    //contributionUrl: 'https://github.com/jakehildreth/BlueTuxedo/pull/32',
  },
];

const allProjectsLink = {label: 'All projects', to: projectsPath};

function projectLink({name, destination}) {
  return {label: name, href: destination};
}

export const projectMenu = {
  type: 'dropdown',
  label: 'Projects',
  position: 'left',
  items: [
    allProjectsLink,
    ...projectGroups.flatMap(({label, projects: groupProjects}) => [
      {type: 'html', value: label, className: 'padding-left--sm margin-top--sm text--bold'},
      ...groupProjects.map(projectLink),
    ]),
  ],
};

export const projectFooterGroup = {
  title: 'Projects',
  items: [
    allProjectsLink,
    ...projects.map(projectLink),
    {label: 'Projects I Contribute To', to: `${projectsPath}#${contributionAnchor}`},
  ],
};
