import './styles.css'
import App from './App.tsx'

const root = document.getElementById('app')

if (root) {
    const app = new App()
    app.render(root)
}
