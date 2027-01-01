export type PersonRole = 'pi' | 'phd' | 'postdoc' | 'project-assistant' | 'collaborator';

export const PERSON_ROLE_LABEL: Record<PersonRole, string> = {
  pi: 'PI',
  phd: 'PhD',
  postdoc: 'Postdoc',
  'project-assistant': 'Project Assistant',
  collaborator: 'Collaborator'
};
