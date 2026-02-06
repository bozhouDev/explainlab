import React from 'react';
import { theme } from '../theme';

export interface TableProps {
  headers?: string[];
  rows?: string[][];
  fill?: string;
  headerFill?: string;
  stroke?: string;
  textColor?: string;
  headerTextColor?: string;
  fontSize?: number;
}

export const Table: React.FC<TableProps> = ({
  headers = [],
  rows = [],
  fill = 'transparent',
  headerFill = 'transparent',
  stroke,
  textColor,
  headerTextColor,
  fontSize = 18,
}) => {
  const strokeColor = stroke ?? theme.colors.ink;
  const strokeWidth = theme.tokens.strokeWidth.thin;
  const colCount = headers.length || (rows[0]?.length ?? 0);

  if (colCount === 0) return null;

  // "Tic-tac-toe" style: Lines instead of borders
  // We can use SVG to draw the grid lines to make them imperfect if we wanted, 
  // but for now, we'll use border-bottom/right but WITHOUT the outer box to make it open.

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: theme.typography.hand, // Handwritten table!
      }}
    >
      {headers.length > 0 && (
        <div
          style={{
            display: 'flex',
            backgroundColor: headerFill,
            borderBottom: `${strokeWidth}px solid ${strokeColor}`,
            marginBottom: 4,
          }}
        >
          {headers.map((header, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                padding: '12px 16px',
                fontSize: fontSize * 1.1,
                fontWeight: 700,
                color: headerTextColor ?? theme.colors.ink,
                textAlign: 'center',
                // Vertical lines between columns, but maybe not on the edges? 
                // Let's keep internal vertical lines
                borderRight: i < headers.length - 1 ? `${strokeWidth}px solid ${strokeColor}` : 'none',
              }}
            >
              {header}
            </div>
          ))}
        </div>
      )}

      {rows.map((row, rowIdx) => (
        <div
          key={rowIdx}
          style={{
            display: 'flex',
            backgroundColor: fill,
            // Dashed lines for rows look more "notebook" like? Or just thin solid
            borderBottom: rowIdx < rows.length - 1 ? `1px solid ${strokeColor}88` : 'none',
            flex: 1,
          }}
        >
          {row.map((cell, cellIdx) => (
            <div
              key={cellIdx}
              style={{
                flex: 1,
                padding: '10px 16px',
                fontSize,
                fontWeight: 500,
                color: textColor ?? theme.colors.ink,
                textAlign: 'center',
                borderRight: cellIdx < row.length - 1 ? `1px solid ${strokeColor}88` : 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {cell}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};
