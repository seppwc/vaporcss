<img style="display:flex; margin: 0 auto 0;"  src="https://gist.githubusercontent.com/Phl3bas/d62812437aae55752f86638d39a268db/raw/4552769b167eb696b49c27f38a521f3b99e42918/vaporcss-logo.svg" onerror="this.style.display = 'none';">

 <h5 style="margin:0 auto 0; text-align:center; text-wrap: pretty">A Fully Typesafe CSS-in-JS solution that compiles away to Atomic CSS Classes</h5>

<h1 style="text-align:center; width: 100%; color: #EE4B2B;">THIS PROJECT IS CURRENTLY IN PRE-RELEASE: USE AT OWN RISK!</h1>

#### `defineStyles`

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
.a-1fj292 {background: #232322;}
.a-f22233rf {color: white;}
.a-2rf22f2 {background: indigo;}
```

#### `defineVar`

```typescript
import { defineStyles, defineVar } from 'vaporcss'

const textColor = defineVar('white')


const styles = defineStyles({
    container: {
        background: "#232322",
        color: textColor
    },
    button: {
        background: "indigo",
        color: "textColor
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
    container: "container-0 a-1fj292w a-f22233s",
    button: "button-0 a-2rf22f2 a-f22233s"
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
    .a-1fj292w{background:#232322;}
    .a-f22233s{color:var(--vcp-12r0f02:white);}
    .a-2rf22f2{background:indigo;}
```
