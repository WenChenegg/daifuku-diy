export type Post = {
  html?:string; id: string; title: string; text: string; images: string[];
  createdAt: string | null; url: string; tags: string[];
  provenance: 'api' | 'conversation-preview' | 'public-page';
};
export type Page = { posts: Post[]; hasMore?: boolean };
export interface SourceAdapter { fetchPage(page: number): Promise<Page> }
export type Snapshot = { version: 1; syncedAt: string | null; posts: Post[] };
export interface ContentStore {
  read(): Promise<Snapshot | null>;
  write(snapshot: Snapshot): Promise<void>;
  lock(): Promise<(() => Promise<void>) | null>;
}

