
<img style="display:flex; margin: 0 auto 0;"  src="https://gist.githubusercontent.com/Phl3bas/d62812437aae55752f86638d39a268db/raw/4552769b167eb696b49c27f38a521f3b99e42918/vaporcss-logo.svg" onerror="this.style.display = 'none';"> 


 <h5 style="margin:0 auto 0; text-align:center; text-wrap: pretty">A Fully Typesafe CSS-in-JS solution that compiles away to Atomic CSS Classes</h5>


<h1 style="text-align:center; width: 100%; color: #EE4B2B;">THIS PROJECT IS CURRENTLY IN PRE-RELEASE: USE AT OWN RISK!</h1>


### Installation

installation requires the package `vaporcss` and the most relevant build step plugin for your project, these can be installed as DevDependancies

```bash
npm install -D vaporcss <ADDITIONAL PLUGIN>
// or
 yarn add -D vaporcss <ADDITIONAL PLUGIN>
// or 
pnpm add -D vaporcss <ADDITIONAL PLUGIN>
```

Plugins:

`@vaporcss/babel-plugin`
`@vaporcss/rollup-plugin` 
`@vaporcss/vite-plugin` // NOT YET AVAILABLE
`@vaporcss/next-plugin`


#### Basic Usage

```typescript
import { defineStyles } from 'vaporcss'

const styles = defineStyles({
    container: {
        background: "#232322",
        color: "white"
    },
    button: {
        background: "indigo",
        color: "white"
    }
})


function MyComponent(){
    return (
        <div className={styles.container}>
            <p>Hello Vaporjs</p>
            <button className={styles.button}>click me</button>
        </div>)
}
```

compiles to


`js output`
```typescript

const styles = {
    container: "container-0 a-1fj292 a-f22233rf",
    button: "button-0 a-2rf22f2 a-f22233rf"
}



function MyComponent(){
    return (
        <div className={styles.container}>
            <p>Hello Vaporjs</p>
            <button className={styles.button}>click me</button>
        </div>)
}

```

`css output`

```css
    .a-1fj292{background: #232322;}
    .a-f22233rf{ color: white;}
    .a-2rf22f2{ background: indigo;}
```



### Plugin Note:

`@vaporcss/babel-plugin` has no 'bundle' step for the css due to the nature of babel so this will need to be handled by yourself if using babel directly

example:
```typescript
    const result = await transformAsync(inputCode, {
        babelrc: false,
        filename: currentFileName,
        ...otherBabelOptions,
        plugins: [...plugins, [VaporCSSPlugin, {...vaporOptions}]],
      });

    const rulesFromFile = result.metadata.vaporcss.rules

    //store the rules in some global variable across files
    allCSSRules.push(rulesFromFile)

    //later once all files processed
    const rules = Object.values(allCSSRules).flat();

    const css = Array.from(new Set(rules.map((rule) => rule[1]))).join('\n');

    const fs = require('node:fs/promises'); 
    fs.writeFile('./vapor.css', css)

```
