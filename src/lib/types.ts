export interface Profile {
  id: string;
  email: string;
  display_name: string;
}

export interface DocumentShare {
  id: string;
  document_id: string;
  shared_with_id: string;
  can_edit: boolean;
  profiles?: Profile;
}

export interface DocumentEditor {
  user_id: string;
  last_edited_at: string;
  profiles?: Profile;
}

export interface Document {
  id: string;
  owner_id: string;
  title: string;
  content: object;
  created_at: string;
  updated_at: string;
  profiles?: Profile; // joined owner, when fetched via the shared-with-me query
  document_shares?: DocumentShare[];
  document_editors?: DocumentEditor[];
}

export const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };
