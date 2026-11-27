
window.addEventListener("DOMContentLoaded", () => {

    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");

    const scoreDisplay = document.getElementById("score");
    const livesDisplay = document.getElementById("lives");
    const waveDisplay = document.getElementById("wave");

    const overlay = document.getElementById("overlay");
    const overlayTitle = document.getElementById("overlay-title");
    const overlayText = document.getElementById("overlay-text");
    const startButton = document.getElementById("start-button");

    let score = 0;
    let lives = 3;
    let wave = 1;

    let enemies = [];
    let bullets = [];
    let particles = [];
    let stars = [];

    let keys = {};

    let running = false;
    let paused = false;

    let lastTime = 0;
    let spawnTimer = 0;
    let spawnQueue = 0;
    let waveTimer = 0;
    let shootTimer = 0;

    const player = {
        x: 400,
        y: 475,
        width: 38,
        height: 42,
        speed: 340
    };

    // CRIAR ESTRELAS
    function createStars() {
        stars = [];

        for (let i = 0; i < 150; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2 + 0.5,
                speed: 15 + Math.random() * 55,
                alpha: Math.random()
            });
        }
    }

    // CONTROLES
    document.addEventListener("keydown", (e) => {
        const key = e.key.toLowerCase();

        if (e.code === "Space") {
            e.preventDefault();
        }

        keys[key] = true;

        if (key === "p" && running) {
            paused = !paused;
            lastTime = performance.now();
        }
    });

    document.addEventListener("keyup", (e) => {
        keys[e.key.toLowerCase()] = false;
    });

    // NAVE
    function drawPlayer() {
        ctx.save();
        ctx.translate(player.x, player.y);

        // Motor
        ctx.shadowBlur = 20;
        ctx.shadowColor = "#ff3cba";
        ctx.fillStyle = "#ff3cba";

        ctx.beginPath();
        ctx.moveTo(-8, 13);
        ctx.lineTo(0, 32 + Math.random() * 7);
        ctx.lineTo(8, 13);
        ctx.closePath();
        ctx.fill();

        // Asas
        ctx.shadowColor = "#9747ff";
        ctx.fillStyle = "#9747ff";

        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(-24, 18);
        ctx.lineTo(-10, 15);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(24, 18);
        ctx.lineTo(10, 15);
        ctx.closePath();
        ctx.fill();

        // Corpo
        ctx.shadowColor = "#00eaff";
        ctx.fillStyle = "#00d9ff";

        ctx.beginPath();
        ctx.moveTo(0, -27);
        ctx.lineTo(15, 13);
        ctx.lineTo(0, 20);
        ctx.lineTo(-15, 13);
        ctx.closePath();
        ctx.fill();

        // Cabine
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.ellipse(0, -7, 6, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    // INIMIGOS
    function createEnemy() {
        return {
            x: 30 + Math.random() * (canvas.width - 60),
            y: -30,
            width: 40,
            height: 40,
            speed: 85 + wave * 8,
            dead: false
        };
    }

    function drawEnemy(enemy) {
        ctx.save();
        ctx.translate(enemy.x, enemy.y);

        ctx.shadowBlur = 18;
        ctx.shadowColor = "#ff3cba";
        ctx.fillStyle = "#a52dff";

        ctx.beginPath();
        ctx.moveTo(-20, -9);
        ctx.lineTo(-12, -19);
        ctx.lineTo(0, -12);
        ctx.lineTo(12, -19);
        ctx.lineTo(20, -9);
        ctx.lineTo(15, 13);
        ctx.lineTo(0, 19);
        ctx.lineTo(-15, 13);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 8;
        ctx.fillStyle = "#ffb8e8";

        ctx.fillRect(-10, -5, 5, 5);
        ctx.fillRect(5, -5, 5, 5);

        ctx.restore();
    }

    // GERAR ONDA
    function spawnWave() {
        // QUANTIDADE: 5 + wave * 2.
        // VELOCIDADE: 85 + wave * 8 pixels por segundo.
        // INTERVALO: 1.1 segundos entre inimigos.
        // A quantidade e a velocidade crescem por onda,
        // enquanto o intervalo mantém o fluxo constante.

        spawnQueue = 5 + wave * 2;
        spawnTimer = 0;
    }

    // TIROS
    function shoot() {
        if (shootTimer > 0) return;

        bullets.push({
            x: player.x,
            y: player.y - 25,
            width: 6,
            height: 18,
            speed: 520,
            dead: false
        });

        shootTimer = 0.22;
    }

    function drawBullets() {
        bullets.forEach(bullet => {
            ctx.save();

            ctx.shadowBlur = 20;
            ctx.shadowColor = "#00eaff";
            ctx.fillStyle = "#ffffff";

            ctx.fillRect(
                bullet.x - bullet.width / 2,
                bullet.y - bullet.height / 2,
                bullet.width,
                bullet.height
            );

            ctx.restore();
        });
    }

    // EXPLOSÃO
    function createExplosion(x, y) {
        for (let i = 0; i < 10; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 70 + Math.random() * 170;

            particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.8,
                maxLife: 0.8,
                size: 2 + Math.random() * 4,
                color: Math.random() > 0.5 ? "#00eaff" : "#ff3cba"
            });
        }
    }

    function updateParticles(dt) {
        particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            p.vx *= 0.98;
            p.vy *= 0.98;
        });

        particles = particles.filter(p => p.life > 0);
    }

    function drawParticles() {
        particles.forEach(p => {
            ctx.save();

            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.shadowBlur = 15;
            ctx.shadowColor = p.color;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        });
    }

    // COLISÃO
    function collision(a, b) {
        return (
            a.x - a.width / 2 < b.x + b.width / 2 &&
            a.x + a.width / 2 > b.x - b.width / 2 &&
            a.y - a.height / 2 < b.y + b.height / 2 &&
            a.y + a.height / 2 > b.y - b.height / 2
        );
    }

    // MOVIMENTAÇÃO
    function updatePlayer(dt) {
        if (keys["arrowleft"] || keys["a"]) {
            player.x -= player.speed * dt;
        }

        if (keys["arrowright"] || keys["d"]) {
            player.x += player.speed * dt;
        }

        player.x = Math.max(25, Math.min(775, player.x));

        if (keys[" "]) {
            shoot();
        }
    }

    // ATUALIZAR INIMIGOS
    function updateEnemies(dt) {
        enemies.forEach(enemy => {
            if (enemy.dead) return;

            enemy.y += enemy.speed * dt;

            // Inimigo que escapa retira uma vida.
            if (enemy.y > canvas.height + 25) {
                enemy.dead = true;
                lives--;

                livesDisplay.textContent = String(lives).padStart(2, "0");

                if (lives <= 0) {
                    endGame();
                }
            }
        });
    }

    // ATUALIZAR TIROS
    function updateBullets(dt) {
        bullets.forEach(bullet => {
            bullet.y -= bullet.speed * dt;

            if (bullet.y < -20) {
                bullet.dead = true;
            }
        });
    }

    // COLISÕES ENTRE TIROS E INIMIGOS
    function checkCollisions() {
        bullets.forEach(bullet => {
            if (bullet.dead) return;

            enemies.forEach(enemy => {
                if (enemy.dead || bullet.dead) return;

                if (collision(bullet, enemy)) {
                    bullet.dead = true;
                    enemy.dead = true;

                    score += 10;

                    scoreDisplay.textContent =
                        String(score).padStart(5, "0");

                    createExplosion(enemy.x, enemy.y);
                }
            });
        });

        bullets = bullets.filter(b => !b.dead);
        enemies = enemies.filter(e => !e.dead);
    }

    // ESTRELAS
    function updateStars(dt) {
        stars.forEach(star => {
            star.y += star.speed * dt;

            if (star.y > canvas.height) {
                star.y = 0;
                star.x = Math.random() * canvas.width;
            }
        });
    }

    function drawBackground() {
        const gradient = ctx.createLinearGradient(0, 0, 0, 550);

        gradient.addColorStop(0, "#09051d");
        gradient.addColorStop(0.5, "#100b2a");
        gradient.addColorStop(1, "#050816");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 800, 550);

        // Nebulosa roxa
        const glow = ctx.createRadialGradient(
            180, 180, 5, 180, 180, 220
        );

        glow.addColorStop(0, "#5720a533");
        glow.addColorStop(1, "transparent");

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 800, 550);

        // Estrelas
        stars.forEach(star => {
            ctx.globalAlpha = 0.4 + star.alpha * 0.6;
            ctx.fillStyle = "#c8efff";

            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.globalAlpha = 1;
    }

    // DESENHAR JOGO
    function draw() {
        drawBackground();
        drawBullets();

        enemies.forEach(drawEnemy);

        drawPlayer();
        drawParticles();

        if (paused) {
            ctx.fillStyle = "#050510cc";
            ctx.fillRect(0, 0, 800, 550);

            ctx.textAlign = "center";
            ctx.shadowBlur = 20;
            ctx.shadowColor = "#00eaff";
            ctx.fillStyle = "#00eaff";
            ctx.font = "bold 38px Arial";

            ctx.fillText("PAUSED", 400, 265);

            ctx.shadowBlur = 0;
            ctx.fillStyle = "#ffffff";
            ctx.font = "17px Arial";

            ctx.fillText("Pressione P para continuar", 400, 305);
        }
    }

    // FIM DE JOGO
    function endGame() {
        running = false;
        paused = false;

        overlay.style.display = "flex";

        overlayTitle.innerHTML = 'MISSION<br><span>FAILED</span>';

        overlayText.innerHTML =
            "Sua missão terminou.<br>Pontuação final: " + score;

        startButton.textContent = "TENTAR NOVAMENTE →";
    }

    // LOOP PRINCIPAL
    function gameLoop(timestamp) {
        if (!running) return;

        const dt = Math.min(
            (timestamp - lastTime) / 1000,
            0.033
        );

        lastTime = timestamp;

        if (!paused) {
            updatePlayer(dt);
            updateEnemies(dt);
            updateBullets(dt);
            checkCollisions();
            updateParticles(dt);
            updateStars(dt);

            shootTimer = Math.max(0, shootTimer - dt);

            // CRIAR INIMIGOS
            if (spawnQueue > 0) {
                spawnTimer += dt;

                if (spawnTimer >= 1.1) {
                    enemies.push(createEnemy());
                    spawnQueue--;
                    spawnTimer = 0;
                }
            }

            // PRÓXIMA ONDA
            if (spawnQueue === 0 && enemies.length === 0) {
                waveTimer += dt;

                if (waveTimer >= 2.5) {
                    wave++;
                    waveDisplay.textContent =
                        String(wave).padStart(2, "0");

                    waveTimer = 0;
                    spawnWave();
                }
            }
        }

        draw();

        if (running) {
            requestAnimationFrame(gameLoop);
        }
    }

    // INICIAR / REINICIAR
    function startGame() {
        score = 0;
        lives = 3;
        wave = 1;

        enemies = [];
        bullets = [];
        particles = [];

        player.x = 400;

        spawnTimer = 0;
        spawnQueue = 0;
        waveTimer = 0;
        shootTimer = 0;

        keys = {};

        paused = false;
        running = true;

        scoreDisplay.textContent = "00000";
        livesDisplay.textContent = "03";
        waveDisplay.textContent = "01";

        createStars();

        overlay.style.display = "none";

        spawnWave();

        lastTime = performance.now();

        requestAnimationFrame(gameLoop);
    }

    // BOTÃO DE INICIAR
    startButton.addEventListener("click", startGame);

    // DESENHAR TELA INICIAL
    createStars();
    draw();

});



// ==============================
// DESENHAR O JOGO
// ==============================

function draw() {
    // Limpa a tela
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Fundo com estrelas
    for (let i = 0; i < 40; i++) {
        ctx.fillStyle = "#E6E6E6";

        ctx.fillRect(
            (i * 97) % canvas.width,
            (i * 53) % canvas.height,
            2,
            2
        );
    }

    // Desenha o jogador
    player.draw();

    // Desenha inimigos
    enemies.forEach((enemy) => {
        enemy.draw();
    });

    // Desenha tiros
    bullets.forEach((bullet) => {
        bullet.draw();
    });

    // Tela de pausa
    if (pause) {
        drawOverlay(
            "PAUSADO",
            "Pressione P para continuar"
        );
    }

    // Tela de Game Over
    if (gameOver) {
        drawOverlay(
            "GAME OVER",
            "Pressione R para reiniciar"
        );
    }
}


// ==============================
// INICIAR JOGO
// ==============================

function startGame() {
    player = new Player();

    bullets = [];
    enemies = [];

    score = 0;
    lives = 3;
    waves = 1;

    spawnTimer = 0;
    pause = false;
    gameOver = false;
    last = 0;

    syncHud();
}


// ==============================
// ATUALIZAR O JOGO
// ==============================

function update(dt) {
    if (pause || gameOver) {
        return;
    }

    player.update(dt);

    bullets.forEach((bullet) => {
        bullet.update(dt);
    });

    enemies.forEach((enemy) => {
        enemy.update(dt);
    });

    // Criar inimigos
    spawnWave(dt);

    // Colisão: tiro e inimigo
    bullets.forEach((bullet) => {
        enemies.forEach((enemy) => {
            if (!bullet.dead && !enemy.dead && aabb(bullet, enemy)) {
                bullet.dead = true;
                enemy.dead = true;

                score += 15;
            }
        });
    });

    // Colisão: inimigo e jogador
    enemies.forEach((enemy) => {
        if (!enemy.dead && aabb(player, enemy)) {
            enemy.dead = true;
            lives--;

            if (lives <= 0) {
                gameOver = true;
            }
        }
    });

    // Remove objetos destruídos
    enemies = enemies.filter((enemy) => !enemy.dead);
    bullets = bullets.filter((bullet) => !bullet.dead);

    // Aumenta a onda conforme os pontos
    if (score >= waves * 100) {
        waves++;
    }

    syncHud();
}


// ==============================
// CRIAR INIMIGOS
// ==============================

function spawnWave(dt) {
    spawnTimer -= dt;

    if (spawnTimer <= 0) {
        // Posição aleatória
        const x = Math.random() * (canvas.width - 35);

        // Velocidade aumenta a cada onda
        const speed = 80 + waves * 15;

        enemies.push(
            new Enemy(x, -40, speed)
        );

        // Tempo para o próximo inimigo
        spawnTimer = Math.max(
            0.4,
            1.2 - waves * 0.05
        );
    }
}


// ==============================
// ATUALIZAR HUD
// ==============================

function syncHud() {
    scoreEl.textContent = score;
    livesEl.textContent = lives;
    wavesEl.textContent = waves;
}


// ==============================
// PAUSA E GAME OVER
// ==============================

function drawOverlay(text, sub) {
    // Fundo escuro
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Texto principal
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";

    ctx.font = "bold 32px Arial";
    ctx.fillText(
        text,
        canvas.width / 2,
        canvas.height / 2
    );

    // Texto menor
    ctx.font = "18px Arial";
    ctx.fillText(
        sub,
        canvas.width / 2,
        canvas.height / 2 + 40
    );
}


// ==============================
// LOOP PRINCIPAL
// ==============================

function loop(timestamp) {
    if (!last) {
        last = timestamp;
    }

    // Calcula o tempo entre os quadros
    const dt = Math.min(
        0.033,
        (timestamp - last) / 1000
    );

    last = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(loop);
}


// ==============================
// COMEÇAR O JOGO
// ==============================

startGame();
requestAnimationFrame(loop);