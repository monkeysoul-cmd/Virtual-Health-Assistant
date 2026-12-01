import React from 'react';

/**
 * Quiet dark background surface with subtle clinical cross grid
 */
export function BackgroundMesh() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 bg-[#0b0d14]">
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 25v10M25 30h10' stroke='%2310b981' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E")`,
          backgroundSize: '60px 60px',
        }}
      />
    </div>
  );
}

export default BackgroundMesh;
