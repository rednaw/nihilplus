export type PersonRole = 'pi' | 'phd' | 'postdoc' | 'collaborator';

export const PERSON_ROLE_LABEL: Record<PersonRole, string> = {
  pi: 'PI',
  phd: 'PhD',
  postdoc: 'Postdoc',
  collaborator: 'Collaborator'
};
