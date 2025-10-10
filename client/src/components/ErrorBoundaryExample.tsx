import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorBoundary, useErrorHandler } from "@/components/ErrorBoundary";

/**
 * Example component that demonstrates how to use ErrorBoundary
 * This is for demonstration purposes only - remove in production
 */

// Component that throws an error
function BuggyComponent() {
  const [count, setCount] = useState(0);

  if (count === 3) {
    // Simulate an error
    throw new Error("Intentional error: Count reached 3!");
  }

  return (
    <div className="p-4">
      <p className="mb-4">Count: {count}</p>
      <Button onClick={() => setCount(count + 1)}>
        Increment (Error at 3)
      </Button>
    </div>
  );
}

// Component that uses the error handler hook
function ComponentWithHook() {
  const { throwError } = useErrorHandler();

  const handleClick = () => {
    try {
      // Simulate some operation that might fail
      const result = Math.random();
      if (result < 0.5) {
        throw new Error("Random error occurred!");
      }
    } catch (error) {
      throwError(error as Error);
    }
  };

  return (
    <div className="p-4">
      <Button onClick={handleClick} variant="outline">
        Random Error (50% chance)
      </Button>
    </div>
  );
}

// Example: Using ErrorBoundary with custom fallback
function CustomFallback() {
  return (
    <div className="p-8 text-center">
      <h2 className="text-xl font-bold mb-2">Custom Error UI</h2>
      <p className="text-muted-foreground">This is a custom error fallback</p>
      <Button onClick={() => window.location.reload()} className="mt-4">
        Reload Page
      </Button>
    </div>
  );
}

// Main example component
export function ErrorBoundaryExample() {
  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-bold">Error Boundary Examples</h1>

      {/* Example 1: Basic Error Boundary */}
      <Card className="p-4">
        <h2 className="text-lg font-semibold mb-4">Example 1: Basic Error Boundary</h2>
        <ErrorBoundary>
          <BuggyComponent />
        </ErrorBoundary>
      </Card>

      {/* Example 2: Error Boundary with Custom Fallback */}
      <Card className="p-4">
        <h2 className="text-lg font-semibold mb-4">Example 2: Custom Fallback UI</h2>
        <ErrorBoundary fallback={<CustomFallback />}>
          <BuggyComponent />
        </ErrorBoundary>
      </Card>

      {/* Example 3: Error Boundary with Hook */}
      <Card className="p-4">
        <h2 className="text-lg font-semibold mb-4">Example 3: Using Error Hook</h2>
        <ErrorBoundary>
          <ComponentWithHook />
        </ErrorBoundary>
      </Card>

      {/* Example 4: Multiple Boundaries */}
      <Card className="p-4">
        <h2 className="text-lg font-semibold mb-4">Example 4: Isolated Error Boundaries</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="border p-4 rounded">
            <p className="text-sm mb-2">Component A (isolated)</p>
            <ErrorBoundary>
              <BuggyComponent />
            </ErrorBoundary>
          </div>
          <div className="border p-4 rounded">
            <p className="text-sm mb-2">Component B (isolated)</p>
            <ErrorBoundary>
              <BuggyComponent />
            </ErrorBoundary>
          </div>
        </div>
      </Card>
    </div>
  );
}

/**
 * USAGE GUIDE:
 * 
 * 1. Basic Usage:
 *    <ErrorBoundary>
 *      <YourComponent />
 *    </ErrorBoundary>
 * 
 * 2. With Custom Fallback:
 *    <ErrorBoundary fallback={<CustomErrorUI />}>
 *      <YourComponent />
 *    </ErrorBoundary>
 * 
 * 3. With Error Callback:
 *    <ErrorBoundary onError={(error, info) => logToService(error)}>
 *      <YourComponent />
 *    </ErrorBoundary>
 * 
 * 4. Using Error Hook (in functional components):
 *    const { throwError } = useErrorHandler();
 *    try {
 *      // your code
 *    } catch (error) {
 *      throwError(error as Error);
 *    }
 */
