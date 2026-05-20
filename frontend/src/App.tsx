import { Router, Route, Switch } from "wouter";
import { Layout } from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Pipeline from "@/pages/Pipeline";
import Setup from "@/pages/Setup";
import Settings from "@/pages/Settings";
import Guide from "@/pages/Guide";

export default function App() {
  return (
    <Router>
      <Layout>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/pipeline" component={Pipeline} />
          <Route path="/setup" component={Setup} />
          <Route path="/settings" component={Settings} />
          <Route path="/guide" component={Guide} />
          <Route>
            <div className="flex h-64 items-center justify-center">
              <p className="text-slate-400">페이지를 찾을 수 없습니다.</p>
            </div>
          </Route>
        </Switch>
      </Layout>
    </Router>
  );
}
