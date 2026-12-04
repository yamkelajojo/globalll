import { RouterProvider } from 'react-router';
import { createAppRouter } from './router';

const router = createAppRouter();

export const AppProviders = () => <RouterProvider router={router} />;
