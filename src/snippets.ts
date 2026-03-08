export const SNIPPETS = {
  'react-fc': `import React from 'react';

interface Props {
  
}

export const Component: React.FC<Props> = (props) => {
  return (
    <div>
      
    </div>
  );
};`,
  'useEffect': `useEffect(() => {
  
  return () => {
    
  };
}, []);`,
  'useState': `const [state, setState] = useState(initialState);`,
  'console-log': `console.log('DEBUG:', );`,
  'try-catch': `try {
  
} catch (error) {
  console.error(error);
}`,
  'async-function': `const fetchData = async () => {
  try {
    const response = await fetch(url);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(error);
  }
};`
};

export type SnippetKey = keyof typeof SNIPPETS;
