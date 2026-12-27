import { createBrowserRouter } from "react-router";
import { Loader2 } from "lucide-react";
import { AuthLayout, Login, Register } from "../auth";
// import { Workspace } from "../../components";
import { Dashboard, Projects, WorkspaceLayout, EditorPage } from "../workspace";
import { AddFileAndWorkspaceAction, AddNewFileDocumentAction, WorkspaceAction, loginAction, registerAction } from "./actions";
import { favoritesLoader, ProjectLoader, WorkspaceLoader } from "./loaders";

const RouteFallback = () => (
  <div className="flex h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500">
    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
    Loading...
  </div>
);


export default createBrowserRouter([
  // {
  //   path: "/",
  //   element: (
  //     <Workspace>
  //       <p>Show me love</p>
  //     </Workspace>
  //   )
  // },
  {
    path: "/",
    Component: WorkspaceLayout,
    loader: WorkspaceLoader,
    action: WorkspaceAction,
    children: [
      {
        path: "dashboard",
        Component: Dashboard,
        loader: favoritesLoader,
        action: AddFileAndWorkspaceAction,
        hydrateFallbackElement: <RouteFallback />
      },
      {
        path: "projects/:id",
        Component: Projects,
        hydrateFallbackElement: <RouteFallback />,
        loader: ProjectLoader,
        action: AddNewFileDocumentAction
      },
      {
        index: true,
        Component: Dashboard,
        loader: favoritesLoader,
        action: AddFileAndWorkspaceAction,
        hydrateFallbackElement: <RouteFallback />,
      },
      {
        path: "editor/:docId?",
        Component: EditorPage,
        hydrateFallbackElement: <RouteFallback />
      },
      {
        path: "actions",
        action: WorkspaceAction
      }
    ]
  },
  {
    path: "auth",
    Component: AuthLayout,
    children: [
      {
        path: "login",
        Component: Login,
        action: loginAction
      },
      {
        path: "register",
        Component: Register,
        action: registerAction
      },

    ]
  },
]);

