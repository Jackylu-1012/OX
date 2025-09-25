document.addEventListener('DOMContentLoaded', () => {
    // --- Game Constants ---
    const GRID_SIZE = 4;
    const WIN_LENGTH = 4;

    // --- DOM Elements ---
    const rulesModalEl = document.getElementById('rulesModal');
    const coinTossModalEl = document.getElementById('coinTossModal');
    const resultModalEl = document.getElementById('resultModal');
    const startGameBtn = document.getElementById('startGameBtn');
    const headsBtn = document.getElementById('headsBtn');
    const tailsBtn = document.getElementById('tailsBtn');
    const restartGameBtn = document.getElementById('restartGameBtn');
    const gameBoardEl = document.getElementById('game-board');
    const resultTextEl = document.getElementById('resultText');
    const gameCountEl = document.getElementById('game-count');
    const coinContainer = document.getElementById('coin-container');

    // --- Modals ---
    const modalOptions = { backdrop: 'static', keyboard: false };
    const rulesModal = new bootstrap.Modal(rulesModalEl, modalOptions);
    const coinTossModal = new bootstrap.Modal(coinTossModalEl, modalOptions);
    const resultModal = new bootstrap.Modal(resultModalEl, modalOptions);

    // --- Game State ---
    let currentPlayer;
    let playerSymbol;
    let computerSymbol;
    let boardState = Array(GRID_SIZE * GRID_SIZE).fill(null);
    let gameActive = false;
    let gameCount = 0;
    let winningConditions = [];

    // --- SVG Coin ---
    const coinSVG = `
        <svg width="100" height="100" viewBox="0 0 100 100">
            <defs>
                <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style="stop-color:var(--glow-blue);stop-opacity:1" />
                    <stop offset="100%" style="stop-color:var(--glow-red);stop-opacity:1" />
                </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="45" fill="url(#grad1)" stroke="var(--glow-white)" stroke-width="2"/>
            <text x="50" y="65" font-size="40" fill="white" text-anchor="middle" id="coin-text"></text>
        </svg>
    `;
    coinContainer.innerHTML = coinSVG;
    const coinText = document.getElementById('coin-text');

    // -------------------- Game Flow Functions --------------------

    function generateWinningConditions(size, winLength) {
        const conditions = [];
        // Horizontal
        for (let r = 0; r < size; r++) {
            for (let c = 0; c <= size - winLength; c++) {
                const condition = [];
                for (let i = 0; i < winLength; i++) condition.push(r * size + c + i);
                conditions.push(condition);
            }
        }
        // Vertical
        for (let c = 0; c < size; c++) {
            for (let r = 0; r <= size - winLength; r++) {
                const condition = [];
                for (let i = 0; i < winLength; i++) condition.push((r + i) * size + c);
                conditions.push(condition);
            }
        }
        // Diagonal (top-left to bottom-right)
        for (let r = 0; r <= size - winLength; r++) {
            for (let c = 0; c <= size - winLength; c++) {
                const condition = [];
                for (let i = 0; i < winLength; i++) condition.push((r + i) * size + (c + i));
                conditions.push(condition);
            }
        }
        // Diagonal (top-right to bottom-left)
        for (let r = 0; r <= size - winLength; r++) {
            for (let c = winLength - 1; c < size; c++) {
                const condition = [];
                for (let i = 0; i < winLength; i++) condition.push((r + i) * size + (c - i));
                conditions.push(condition);
            }
        }
        return conditions;
    }

    function initGame() {
        winningConditions = generateWinningConditions(GRID_SIZE, WIN_LENGTH);
        rulesModal.show();
    }

    startGameBtn.addEventListener('click', () => {
        rulesModal.hide();
        coinTossModal.show();
        coinText.textContent = '?';
    });

    headsBtn.addEventListener('click', () => handleCoinChoice('HEADS'));
    tailsBtn.addEventListener('click', () => handleCoinChoice('TAILS'));

    function handleCoinChoice(playerChoice) {
        headsBtn.disabled = true;
        tailsBtn.disabled = true;

        let flips = 0;
        const maxFlips = 10 + Math.floor(Math.random() * 10);
        const flipInterval = setInterval(() => {
            coinText.textContent = Math.random() > 0.5 ? 'H' : 'T';
            flips++;
            if (flips >= maxFlips) {
                clearInterval(flipInterval);
                finishCoinToss(playerChoice);
            }
        }, 100);
    }
    
    function finishCoinToss(playerChoice) {
        const result = Math.random() > 0.5 ? 'HEADS' : 'TAILS';
        coinText.textContent = result.charAt(0);
        const coinTossResultEl = coinTossModalEl.querySelector('.modal-body p');

        if (playerChoice === result) {
            coinTossResultEl.textContent = 'Result: ' + result + '. You have the first move.';
            playerSymbol = 'X';
            computerSymbol = 'O';
            currentPlayer = 'player';
        } else {
            coinTossResultEl.textContent = 'Result: ' + result + '. The opponent moves first.';
            playerSymbol = 'O';
            computerSymbol = 'X';
            currentPlayer = 'computer';
        }

        setTimeout(() => {
            coinTossModal.hide();
            startNewRound();
            coinTossResultEl.textContent = 'Choose a side:'; // Reset for next time
        }, 2000);
    }

    function startNewRound() {
        gameActive = true;
        boardState.fill(null);
        gameBoardEl.innerHTML = '';
        headsBtn.disabled = false;
        tailsBtn.disabled = false;

        for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.index = i;
            cell.addEventListener('click', handleCellClick, { once: true });
            gameBoardEl.appendChild(cell);
        }
        
        if (gameCount === 0) {
             const gameInfo = document.querySelector('.game-info');
             if(gameInfo) gameInfo.style.visibility = 'visible';
        }
        gameCount++;
        gameCountEl.textContent = gameCount;

        if (currentPlayer === 'computer') {
            setTimeout(computerMove, 500);
        }
    }

    function handleCellClick(event) {
        if (currentPlayer !== 'player' || !gameActive) return;
        const cell = event.target;
        const index = parseInt(cell.dataset.index);
        if (boardState[index] !== null) return;

        makeMove(index, playerSymbol);
        if (checkEndCondition()) return;
        
        currentPlayer = 'computer';
        setTimeout(computerMove, 500);
    }

    function computerMove() {
        if (currentPlayer !== 'computer' || !gameActive) return;
        console.log('AI is thinking...');
        const bestMove = findBestMove();
        if (bestMove.index === undefined) return;
        console.log('AI has decided.');

        makeMove(bestMove.index, computerSymbol);
        if (checkEndCondition()) return;

        currentPlayer = 'player';
    }

    function makeMove(index, symbol) {
        boardState[index] = symbol;
        const cell = gameBoardEl.querySelector(`[data-index='${index}']`);
        cell.textContent = symbol;
        cell.classList.add(symbol);
        cell.style.cursor = 'not-allowed';
        cell.removeEventListener('click', handleCellClick);
    }

    function checkEndCondition() {
        if (checkWinner(boardState, playerSymbol)) {
            endGame('VICTORY');
            return true;
        } else if (checkWinner(boardState, computerSymbol)) {
            endGame('DEFEAT');
            return true;
        } else if (boardState.every(cell => cell !== null)) {
            endGame('STALEMATE');
            return true;
        }
        return false;
    }

    function endGame(message) {
        gameActive = false;
        resultTextEl.textContent = message;
        if (message === 'STALEMATE') {
            restartGameBtn.textContent = 'PLAY AGAIN';
        } else {
            restartGameBtn.textContent = 'RESTART';
        }
        resultModal.show();
    }
    
    restartGameBtn.addEventListener('click', () => {
        resultModal.hide();
        if (resultTextEl.textContent === 'STALEMATE') {
            startNewRound(); // Only continue on stalemate
        } else {
            gameCount = 0; // Reset for win or loss
            gameCountEl.textContent = '0';
            initGame(); // Go back to the very beginning
        }
    });

    // --- AI LOGIC (MINIMAX with Alpha-Beta Pruning) ---
    function findBestMove() {
        // Adjust depth based on board size to balance performance and intelligence
        const availableCellsCount = boardState.filter(c => c === null).length;
        let depth = 4;
        if (GRID_SIZE > 3) {
            if (availableCellsCount > 12) depth = 3; // Early game
            if (availableCellsCount > 8) depth = 4; // Mid game
            else depth = 5; // End game
        }
        console.log(`AI search depth: ${depth}`);
        return minimax(boardState, computerSymbol, 0, -Infinity, Infinity, depth);
    }

    function minimax(newBoard, currentSymbol, depth, alpha, beta, maxDepth) {
        if (checkWinner(newBoard, playerSymbol)) return { score: -10 + depth };
        if (checkWinner(newBoard, computerSymbol)) return { score: 10 - depth };
        if (depth >= maxDepth || newBoard.every(c => c !== null)) return { score: 0 };

        const availableCells = newBoard.map((c, i) => c === null ? i : null).filter(v => v !== null);
        let bestMove = {};

        if (currentSymbol === computerSymbol) { // Maximizer
            let bestScore = -Infinity;
            for (const index of availableCells) {
                newBoard[index] = currentSymbol;
                let result = minimax(newBoard, playerSymbol, depth + 1, alpha, beta, maxDepth);
                newBoard[index] = null; // backtrack
                if (result.score > bestScore) {
                    bestScore = result.score;
                    bestMove.index = index;
                }
                alpha = Math.max(alpha, bestScore);
                if (beta <= alpha) break; // Prune
            }
            bestMove.score = bestScore;
            return bestMove;
        } else { // Minimizer
            let bestScore = Infinity;
            for (const index of availableCells) {
                newBoard[index] = currentSymbol;
                let result = minimax(newBoard, computerSymbol, depth + 1, alpha, beta, maxDepth);
                newBoard[index] = null; // backtrack
                if (result.score < bestScore) {
                    bestScore = result.score;
                    bestMove.index = index;
                }
                beta = Math.min(beta, bestScore);
                if (beta <= alpha) break; // Prune
            }
            bestMove.score = bestScore;
            return bestMove;
        }
    }

    function checkWinner(board, symbol) {
        return winningConditions.some(condition => condition.every(index => board[index] === symbol));
    }

    // --- Start the whole process ---
    initGame();
});
