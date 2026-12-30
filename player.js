class Player {
	constructor(deck,isUser) {
		this.tableCards=deck.draw(6)
		this.handCards=[]
		this.knownCards=[]
		this.isUser=isUser

		for (let tc of this.tableCards) {
			tc.source = SOURCE_TABLE
		}

		const container=document.createElement("div")
		container.className="playerContainer"
		// Create UI for table cards
		const tableCardsDiv=this.tableCardsDiv=document.createElement("div")
		tableCardsDiv.className="tableCards"
		for (let i=0; i<this.tableCards.length; i++) {
			tableCardsDiv.appendChild(this.tableCards[i].render(i>2))
		}
		container.appendChild(tableCardsDiv)
		
		// Create UI for hand
		const handDiv=this.handDiv=document.createElement("div")
		handDiv.className="hand"
		
		container.appendChild(handDiv)
		
		if (isUser) document.getElementById("own").appendChild(container)
		else document.getElementsByTagName("main")[0].appendChild(container)

		for (let i=0; i<3; i++) this.drawCard()

	}
	drawCard() {
		if (deck.length==0) return 
		const newCard=deck.draw()
		
		this.addToHand(newCard)
	}
	addToHand(card) {
		// Add to hand UI
		const cardContainer=document.createElement("div")
		cardContainer.appendChild(card.render(this.isUser))
		cardContainer.style.setProperty("--card-number",this.handCards.length)
		
		if (this.isUser) cardContainer.onclick=() => {
			this.playCard(card)
		}
		
		this.handDiv.appendChild(cardContainer)
		this.handDiv.style.setProperty("--total-cards",this.handCards.length)

		this.handCards.push(card)
		card.source=SOURCE_HAND

	}
	playCard(card) {
		if (canPlayCard(card)) {
			this.handCards.splice(this.handCards.indexOf(card),1)
			// update hand UI
			card.element.parentElement.remove()
			this.handDiv.style.setProperty("--total-cards",this.handCards.length-1)
			for (let i=0;i< this.handCards.length; i++) {
				this.handCards[i].element.parentElement.style.setProperty("--card-number",i)
			}
			
			tablePile.push(card)
			card.render()
			document.getElementById("tablePileDiv").appendChild(card.element)

			// handle special cards
			if (card.name==10) {
				clearPile()
			}else if (card.name!=2) {
				// if card is not 2 or 10, the turn is over
				this.endTurn()
			}
			
		}
	}
	drawPile() {
		for (let card of tablePile) {
			this.addToHand(card)
		}
		tablePile=[]
		this.endTurn();
	}
	startTurn() {
		if (!this.isUser) {
			const player = this;
			setTimeout(()=>player.botPlay(),1000);
		}
	}
	
	endTurn() {
		if (deck.cards.length>0) {
			for (let i=this.handCards.length; i<3;i++) {
				this.drawCard()
			}
		}
		turn=(turn+1)%players.length
		players[turn].startTurn()
	}
	botPlay() {

		let availableCards=this.handCards

		// if the hand is empty, start playing table cards
		if (this.handCards.length==0) {
			
			for (let i=this.tableCards.length-1; i>=0; i--) {
				// if there are visible cards, they have to be played first
				if (i==2 && availableCards.length>0) break;

				if (this.tableCards[i]!=null) {
					availableCards.push(this.tableCards[i])

					// if it's a hidden card, it has to be played right away. It cannot be
					// compared to others
					if (i<3) {
						break;
					}
				}
			}
		}

		if (availableCards.length==0) alert("Game ended!")

		let playableCards = []
		
		for (let card of availableCards) {
			if (!canPlayCard(card)) {
				playableCards.push(card)
			}
		}
		
		let turn2=turn
		if (playableCards.length==0) {
			// Has to draw the whole table pile into hand
			this.drawPile()

			// if none of the visible table cards OR a chosen hidden
			// card cannot be played, move the "chosen" card to the 
			// player's hand, since it's being drawn with the table pile
			if (availableCards[0].source==SOURCE_TABLE) {
				this.addToHand(availableCards[0])
				this.tableCards.splice(this.tableCards.indexOf(availableCards[0]),1)
			}
		}else if (playableCards.length==1) {
			// Play the only card possible
			this.playCard(playableCards[0])
		}else{
			// For now, possibly a future "easy mode", play the
			// smallest card that isn't a special card. If there's
			// only special cards playable, play them in order 8, 2, 10

			let smallest = playableCards[0]

			// first check for the smallest non-special card
			for (let i=1; i<playableCards.length; i++) {
				if (playableCards[i].isSpecial==false
					&& playableCards[i].number<smallest) smallest=playableCards[i];
			}

			const specialCardPlayingOrder = [8, 2, 10]
			if (!smallest.isSpecial) {
				this.playCard(smallest)
			}else{
				let playThis = [null,null,null]
				for (let c of playableCards) {
					playThis[specialCardPlayingOrder.indexOf(c.name)]=c;
				}
				for (let c of playThis) {
					if (c!=null) {
						this.playCard(c)
						break
					}
				}
			}
			
			// TODO: Calculate possible cards opponents can play
			/*
				Objectives:
				- avoid being unable to play cards
					- only use special cards when necessary
				- get opponents to draw the table pile
					- play cards which the opponent cannot respond to
				- in endgame prioritize ability to play table cards
				
			*/
			
		}
		
		// if it's still this bot's turn after the card was played,
		// process next move
		if (turn==turn2) this.botPlay()
	}
}

function clearPile() {
	 discardPile.concat(tablePile)
	 for (let card of tablePile) {
		card.element.remove()
	 }
	 tablePile=[]
}

function canPlayCard(card) {
	// if there's no card on the table, anything can be played
	if (tablePile.length==0) return true
	
	const topCard=tablePile[tablePile.length-1]
	if (topCard.name==8) {
		// if the top card is 8, only cards ≤8 can be played next
		return card.number<=6
	}
	// 2, 8 and 10 are special cards which can be played anytime
	if (card.isSpecial) return true

	// default case: card can be played if it's higher than or equal to the top card
	return card.number>=topCard.number
	
}

