'use client';

import RouteChoice from './RouteChoice';
import { getDisplayInitial, getDisplayName } from '../lib/display-name';

export default function WelcomeScreen({ user, disabled, onElegir }) {
  const displayName = getDisplayName(user);
  const userInitial = getDisplayInitial(user);

  return (
    <section className="welcome">
      <div className="welcome-hero">
        <div className="welcome-hero__avatar" aria-hidden="true">
          {userInitial}
        </div>
        <h1 className="welcome-hero__greeting">
          {displayName ? (
            <>
              Hola, <span className="welcome-hero__name">{displayName}</span>
            </>
          ) : (
            'Hola'
          )}
        </h1>
      </div>
      <RouteChoice disabled={disabled} onElegir={onElegir} />
    </section>
  );
}
