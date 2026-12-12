import React from 'react';

export default function Attribution() {
  return (
    <footer className="attribution-bar surface-panel">
      <span>Imagery:</span>
      <a
        href="https://lroc.sese.asu.edu/"
        target="_blank"
        rel="noopener noreferrer"
        className="attribution-link"
      >
        NASA LROC
      </a>
      <span>·</span>
      <a
        href="https://trek.nasa.gov/moon/"
        target="_blank"
        rel="noopener noreferrer"
        className="attribution-link"
      >
        JPL Moon Trek
      </a>
    </footer>
  );
}
