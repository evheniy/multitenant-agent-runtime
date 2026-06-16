import { colors } from '../styles.js';

export const GlobalStyles = () => (
  <style>
    {`
      *, *::before, *::after {
        box-sizing: border-box;
      }

      html {
        min-height: 100%;
        background: ${colors.background};
      }

      body {
        min-height: 100%;
        margin: 0;
        background: ${colors.background};
        color: ${colors.text};
      }

      button, input {
        font: inherit;
      }

      button:disabled {
        cursor: not-allowed;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    `}
  </style>
);
