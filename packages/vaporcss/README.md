<center>
<img style=" width: clamp(300px, 100%, 600px); margin-top:40px;"  src="https://raw.githubusercontent.com/Phl3bas/vaporcss/main/assets/logo/vaporcss.svg?token=GHSAT0AAAAAACMYI4HF5AGHD33ILJDWHL5KZQEFVSA" onerror="this.style.display = 'none';"> 


 <h5 style="margin:auto; text-wrap: pretty">A Fully Typesafe CSS-in-JS solution that compiles away to Atomic CSS Classes</h5>


# DO NOT USE STILL IN DEVELOPEMENT
 </center>

### installation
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