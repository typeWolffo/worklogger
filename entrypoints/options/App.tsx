import { useState } from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HistoryView } from './HistoryView';
import { ProjectsView } from './ProjectsView';

type Tab = 'projects' | 'history';

const initialTab = (): Tab =>
  window.location.hash.replace('#', '') === 'history' ? 'history' : 'projects';

export function App() {
  const [tab, setTab] = useState<Tab>(initialTab);

  const select = (next: string) => {
    setTab(next as Tab);
    window.history.replaceState(null, '', `#${next}`);
  };

  return (
    <div className="mx-auto flex max-w-160 flex-col gap-4 px-4 py-8">
      <h1 className="font-extrabold text-2xl">DM3 Worklogger</h1>
      <Tabs value={tab} onValueChange={select}>
        <TabsList>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        <TabsContent value="projects">
          <ProjectsView />
        </TabsContent>
        <TabsContent value="history">
          <HistoryView />
        </TabsContent>
      </Tabs>
    </div>
  );
}
