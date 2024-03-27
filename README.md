
<img style="display:flex; margin: 0 auto 0;"  src="https://gist.githubusercontent.com/Phl3bas/7b211ee20aac016cf7fec6390222c96d/raw/ae4528c00bac680f428a6b24c50547e0aaf71ed3/vaporcss-long-with-tagline.svg" onerror="this.style.display = 'none';"> 




<h1 style="text-align:center; width: 100%; color: #EE4B2B;">THIS PROJECT IS CURRENTLY IN PRE-RELEASE: USE AT OWN RISK!</h1>


### Installation
```bash
npm install -D vaporcss @vaporcss/babel-plugin

yarn add -D vaporcss @vaporcss/babel-plugin

pnpm add -D vaporcss @vaporcss/babel-plugin
```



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
