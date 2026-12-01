'use client';

import { BrowserRouter } from 'react-router-dom';

import { GLOBAL_ROUTE_PREFIX } from '@field-ranger/constants/appConstants';
import { useFrBodyClass } from '@field-ranger/hooks/useFrBodyClass';
import { AppRoutes } from '@field-ranger/AppRoutes';

export default function FieldRangerApp() {
  useFrBodyClass();

  return (
    <BrowserRouter
      basename={GLOBAL_ROUTE_PREFIX}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AppRoutes />
    </BrowserRouter>
  );
}