
<img style="display:flex; margin: 0 auto 0;"  src="/.github/logo.svg" onerror="this.style.display = 'none';"> 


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

- `@vaporcss/babel-plugin`
- `@vaporcss/rollup-plugin` 
- `@vaporcss/vite-plugin`
- `@vaporcss/next-plugin` // NOT YET AVAILABLE


#### Basic Usage

```tsx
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
    container: "container-0 a-1fj292 a-f22233r",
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
    .a-f22233r{color: white;}
    .a-2rf22f2{background: indigo;}
```
