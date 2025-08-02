import React from 'react';

/**
 * Example component demonstrating the new layout system and theme utilities
 * This file shows how to use the new classes added to the global theming system
 */
export const LayoutExample: React.FC = () => {
  return (
    <div className="layout-wrapper">
      {/* Main content container with responsive padding */}
      <div className="container-content">
        
        {/* Example using the new card component classes */}
        <div className="card mb-6">
          <div className="card-header">
            <h2 className="text-responsive-xl font-semibold text-primary">
              Layout System Demo
            </h2>
          </div>
          <div className="card-content space-y-responsive">
            <p className="text-responsive-base text-neutral-600">
              This demonstrates the new global layout wrapper and responsive container system.
            </p>
            
            {/* Example using theme CSS variables */}
            <div className="grid grid-responsive gap-4">
              <div className="bg-primary text-white p-4 rounded-lg">
                <h3 className="font-medium">Primary Theme</h3>
                <p className="text-sm opacity-90">Using var(--color-primary)</p>
              </div>
              
              <div className="bg-success text-white p-4 rounded-lg">
                <h3 className="font-medium">Success Theme</h3>
                <p className="text-sm opacity-90">Using var(--color-success)</p>
              </div>
              
              <div className="bg-warning text-white p-4 rounded-lg">
                <h3 className="font-medium">Warning Theme</h3>
                <p className="text-sm opacity-90">Using var(--color-warning)</p>
              </div>
            </div>
            
            {/* Example using responsive grid utilities */}
            <div className="grid grid-2-cols md:grid-3-cols lg:grid-4-cols gap-4 mt-6">
              <div className="card p-4">
                <h4 className="font-medium text-secondary">Card 1</h4>
                <p className="text-sm text-neutral-500 mt-2">Responsive grid item</p>
              </div>
              <div className="card p-4">
                <h4 className="font-medium text-secondary">Card 2</h4>
                <p className="text-sm text-neutral-500 mt-2">Responsive grid item</p>
              </div>
              <div className="card p-4">
                <h4 className="font-medium text-secondary">Card 3</h4>
                <p className="text-sm text-neutral-500 mt-2">Responsive grid item</p>
              </div>
              <div className="card p-4">
                <h4 className="font-medium text-secondary">Card 4</h4>
                <p className="text-sm text-neutral-500 mt-2">Responsive grid item</p>
              </div>
            </div>
            
            {/* Example using button variants */}
            <div className="flex flex-wrap gap-3 mt-6">
              <button className="btn-primary">Primary Button</button>
              <button className="btn-secondary">Secondary Button</button>
              <button className="btn-success">Success Button</button>
              <button className="btn-danger">Danger Button</button>
              <button className="btn-outline">Outline Button</button>
            </div>
          </div>
        </div>
        
        {/* Example using different container types */}
        <div className="container-narrow mb-6">
          <h3 className="text-responsive-lg font-semibold text-accent mb-4">
            Narrow Container
          </h3>
          <p className="text-responsive-base text-neutral-600">
            This content is constrained to a narrower width for better readability.
          </p>
        </div>
        
        <div className="container-wide">
          <h3 className="text-responsive-lg font-semibold text-accent mb-4">
            Wide Container
          </h3>
          <p className="text-responsive-base text-neutral-600">
            This content uses the wider container for dashboard-style layouts.
          </p>
        </div>
        
      </div>
    </div>
  );
};

export default LayoutExample;
