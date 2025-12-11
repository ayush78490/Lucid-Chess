import React, { Component } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

import { cameraProps, alphaBet, tileSize, lightTone, darkTone, selectTone, modelProps, boardSize, historyTone, dangerTone, gameModes, orbitControlProps, bloomParams, hemiLightProps, spotLightProps, spotLightProps2, pieceMoveSpeed, modelSize, userTypes, resizeUpdateInterval, heroItems, timeLimit } from "../../utils/constant";
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutlinePass } from 'three/examples/jsm/postprocessing/OutlinePass.js';
import { aiMove } from 'js-chess-engine';
import { ang2Rad, getFenFromMatrixIndex, getMatrixIndexFromFen, getMeshPosition, isSamePoint } from "../../utils/helper";

import { socketEvents } from "../../utils/packet";
import PawnModal from "../../components/UI/PawnModal/PawnModal";
import Victory from "../../components/UI/Victory/Victory";
import Loading from "../../components/UI/Loading/Loading";
import InviteFriend from "../../components/UI/InviteFriend/InviteFriend";
import Popup from "../../components/UI/Popup/Popup";
import Loser from "../../components/UI/Loser/Loser";
import GameStateHeader from "../../components/UI/GameState/GameStateHeader";
import GameStateFooter from "../../components/UI/GameState/GameStateFooter";
import Confirm from "../../components/UI/Confirm/Confirm";
import Claim from "../../components/UI/Claim/Claim";

import backPic from '../../assets/img/background.jpg';

import iceWall from '../../assets/img/items/iceWall.png';
import petrify from '../../assets/img/items/petrify.png';
import jumpyShoe from '../../assets/img/items/jumpyShoe.png';
import springPad from '../../assets/img/items/springPad.png';
import thunderstorm from '../../assets/img/items/thunderstorm.png';

import { throttle } from 'lodash-es';
import Inventory from "../../components/UI/Inventory/Inventory";
import "./GameScene.scss";

// Vara Network Wallet Integration
import {
    connectWallet,
    getCurrentWalletConnected,
    formatAddress,
    getSigner,
} from "../../utils/interact.js";
import { networkConfig, GAME_PROGRAM_ID, REWARD_PROGRAM_ID } from '../../utils/address';

// Blockchain betting integration
import { endGame, quitGame } from "../../utils/blockchain-betting";

// Note: Smart contract interaction will be implemented when Vara contracts are deployed
// For now, reward functions are placeholders


export default class Scene extends Component {
    componentDidMount() {
        // Prevent browser back button during game
        window.history.pushState(null, '', window.location.href);
        window.addEventListener('popstate', this.handleBrowserBack);

        // TODO : component state implementation
        this.setState({
            showPieceSelectModal: false,
            showWaitingModal: true,
            waitingModalTitle: "Loading...",
            showInviteModal: false,
            wallet: this.props.wallet,
            status: '',
            showConfirmModal: false,
            showClaimModal: false,
            numConsecutiveWins: window.localStorage.getItem("wins") ? window.localStorage.getItem("wins") : 0,
            bonusReward: 0,
            showInventory: true,
            tax: 2,
            startTimeOfDay: 0,
            // Blockchain tracking
            opponentWallet: null,
            myWallet: this.props.wallet,
            winnerWallet: null,
            // Betting information
            betAmount: this.props.betAmount || 0,
            difficulty: this.props.difficulty || '',
            gameId: this.props.gameId || null,
        });


        this._isMounted = true; // Prevent memory leaks
        this.getTax();
        this.getStartTimeOfDay();

        console.log('Wallet connected:', this.props.wallet || 'No wallet');
        // getCurrentWalletConnected((address, status) => {
        //     this.setState({
        //         wallet: address,
        //         status,
        //     })
        // })

        // this.addWalletListener();

        // this.connectWalletPressed();
        /**********************************  Scene Environment Setup  **********************************/
        /////////////////////////////////////////////////////////////////////////////////////////////////
        // TODO : Create Three.js Scene, Camera, Renderer
        var scene = new THREE.Scene();
        this.scene = scene;

        var camera = new THREE.PerspectiveCamera(cameraProps.fov, cameraProps.aspect, cameraProps.near, cameraProps.far);
        camera.position.x = cameraProps.position.x;
        camera.position.y = cameraProps.position.y;
        camera.position.z = cameraProps.position.z;
        this.camera = camera;

        if (this.props.mode === gameModes['P2E'] && this.props.side === 'white')
            camera.position.z = -cameraProps.position.z;

        var renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true,
        });

        const w_h = this.getWidthHeight(camera.aspect);
        renderer.setSize(w_h.width, w_h.height);

        renderer.shadowMap.enabled = true;

        this.container.appendChild(renderer.domElement);

        var bgTexture = new THREE.TextureLoader().load(backPic);
        bgTexture.minFilter = THREE.LinearFilter;
        scene.background = bgTexture;

        // TODO : Camera Orbit control
        const controls = new OrbitControls(camera, this.container);
        controls.target.set(orbitControlProps.target.x, orbitControlProps.target.y, orbitControlProps.target.z);
        controls.maxPolarAngle = orbitControlProps.maxPolarAngle;
        controls.maxDistance = orbitControlProps.maxDistance;
        controls.minDistance = orbitControlProps.minDistance;
        controls.update();

        var light = new THREE.SpotLight(spotLightProps.color, spotLightProps.intensity);
        light.position.set(-spotLightProps.position.x, spotLightProps.position.y, spotLightProps.position.z);
        light.castShadow = spotLightProps.castShadow;
        light.shadow.bias = spotLightProps.shadow.bias;
        light.shadow.mapSize.width = spotLightProps.shadow.mapSize.width;
        light.shadow.mapSize.height = spotLightProps.shadow.mapSize.height;
        scene.add(light);

        var light2 = new THREE.SpotLight(spotLightProps2.color, spotLightProps2.intensity);
        light2.position.set(-spotLightProps2.position.x, spotLightProps2.position.y, spotLightProps2.position.z);
        light2.castShadow = spotLightProps2.castShadow;
        light2.shadow.bias = spotLightProps2.shadow.bias;
        light2.shadow.mapSize.width = spotLightProps2.shadow.mapSize.width;
        light2.shadow.mapSize.height = spotLightProps2.shadow.mapSize.height;
        scene.add(light2);

        const light3 = new THREE.AmbientLight(0xeeeeee); // soft white light
        scene.add(light3);

        /***************************outline **********************************/
        const composer = new EffectComposer(renderer);
        const renderScene = new RenderPass(scene, camera);

        composer.addPass(renderScene);

        // const redOut = new CustomOutlinePass(
        //     new THREE.Vector2(window.innerWidth, window.innerHeight),
        //     this.scene,
        //     this.camera,
        //     0
        // );
        // const blueOut = new CustomOutlinePass(
        //     new THREE.Vector2(window.innerWidth, window.innerHeight),
        //     this.scene,
        //     this.camera,
        //     1
        // );
        // composer.addPass(redOut);
        // composer.addPass(blueOut);

        // TODO: Scene Outline Effect - Effect composer
        const whiteTeamObjects = []
        const blackTeamObjects = []

        this.whiteTeamObjects = whiteTeamObjects;
        this.blackTeamObjects = blackTeamObjects;

        const outlineParams = {
            edgeStrength: 3,
            edgeGlow: 0,
            edgeThickness: 1,
            pulsePeriod: 0,
            usePatternTexture: false
        };

        const redOutlinePass = new OutlinePass(new THREE.Vector2(window.innerWidth, window.innerHeight), scene, camera, []);
        redOutlinePass.renderToScreen = true;
        redOutlinePass.edgeStrength = outlineParams.edgeStrength;
        redOutlinePass.edgeGlow = outlineParams.edgeGlow;
        redOutlinePass.visibleEdgeColor.set(0xcccccc);
        redOutlinePass.hiddenEdgeColor.set(0x000000);

        const blueOutlinePass = new OutlinePass(new THREE.Vector2(window.innerWidth, window.innerHeight), scene, camera, []);
        blueOutlinePass.renderToScreen = true;
        blueOutlinePass.edgeStrength = outlineParams.edgeStrength;
        blueOutlinePass.edgeGlow = outlineParams.edgeGlow;
        blueOutlinePass.visibleEdgeColor.set(0xff0000);
        blueOutlinePass.hiddenEdgeColor.set(0x000000);

        composer.addPass(redOutlinePass);
        composer.addPass(blueOutlinePass);

        /////////////////////////////////////////////////////////////////////////////////////////////////
        /***********************************************************************************************/

        // TODO : Windows Resize Handle
        var setCanvasDimensions = (canvas, width, height, set2dTransform = false) => {
            const ratio = window.devicePixelRatio;
            canvas.width = width;
            canvas.height = height;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            if (set2dTransform) {
                canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
            }
        }

        window.addEventListener(
            'resize',
            throttle(
                () => {
                    const w_h = this.getWidthHeight(camera.aspect);
                    camera.updateProjectionMatrix();
                    renderer.setSize(w_h.width, w_h.height);
                    setCanvasDimensions(renderer.domElement, w_h.width, w_h.height);
                },
                resizeUpdateInterval,
                { trailing: true }
            )
        );


        // TODO : Ground Meshes Array
        this.boardGroundArray = [];
        // TODO : ChessPieces Array
        this.boardPiecesArray = [];
        // TODO : mesh Array
        this.meshArray = {};

        // GLTF loader for 3D models
        var loader = new GLTFLoader();

        // TODO : Load GLTF models
        Promise.all([
            loader.loadAsync('models/chess-board.glb'),
            loader.loadAsync('models/piece/Golem.glb'),
            loader.loadAsync('models/piece/Cerberus.glb'),
            loader.loadAsync('models/piece/Keo502.glb'),
            loader.loadAsync('models/piece/Bahamut.glb'),
            loader.loadAsync('models/piece/Medusa.glb'),
            loader.loadAsync('models/piece/Kong.glb'),
            loader.loadAsync('models/piece/Fox.glb'),
            loader.loadAsync('models/piece/Lucifer.glb'),
            loader.loadAsync('models/chess-cell.glb'),
            loader.loadAsync('models/item/ice-wall.glb'),
            loader.loadAsync('models/item/net.glb'),
        ]).then((gltfArray) => {

            // TODO : Add chess board to the scene
            var board = gltfArray[0].scene.clone();
            board.scale.set(modelProps.board.scale, modelProps.board.scale, modelProps.board.scale);
            board.position.set(modelProps.board.position.x, modelProps.board.position.y, modelProps.board.position.z);
            scene.add(board);

            board.traverse(n => {
                if (n.isMesh) {
                    n.castShadow = true;
                    n.receiveShadow = true;
                    if (n.material.map) n.material.map.anisotropy = 16;
                }
            });

            this.meshArray['pawn'] = gltfArray[1].scene.clone();
            this.meshArray['knight'] = gltfArray[2].scene.clone();
            this.meshArray['bishop'] = gltfArray[3].scene.clone();
            this.meshArray['rook'] = gltfArray[4].scene.clone();
            this.meshArray['queen'] = gltfArray[5].scene.clone();
            this.meshArray['king'] = gltfArray[6].scene.clone();
            this.meshArray['fox'] = gltfArray[7].scene.clone();
            this.meshArray['lucifer'] = gltfArray[8].scene.clone();

            const iceMesh = gltfArray[10].scene.clone();
            iceMesh.position.set(0, 1, 0);
            iceMesh.scale.set(13, 13, 13);
            iceMesh.rotation.y = Math.PI / 2;
            this.meshArray['iceWall'] = iceMesh;

            const petrifyMesh = gltfArray[11].scene.clone();
            petrifyMesh.scale.set(0.015, 0.015, 0.015);
            petrifyMesh.position.set(0, 1, 0);
            this.meshArray['petrify'] = petrifyMesh.clone();

            // add and initialize board ground and characters 
            for (let i = 0; i < boardSize; i++) {
                this.boardGroundArray.push([]);
                for (let j = 0; j < boardSize; j++) {
                    const tileMesh = gltfArray[9].scene.clone();
                    tileMesh.scale.set(modelProps.cell.scale, modelProps.cell.scale, modelProps.cell.scale);
                    tileMesh.children[0].material = tileMesh.children[0].material.clone()
                    tileMesh.material = tileMesh.children[0].material
                    tileMesh.material.color = (i + j) % 2 ? new THREE.Color(lightTone) : new THREE.Color(darkTone);
                    tileMesh.position.set(j * tileSize - tileSize * 3.5 + 0.035, 0.5, -(i * tileSize - tileSize * 3.5));

                    tileMesh.children[0].traverse(n => {
                        if (n.isMesh) {
                            n.castShadow = true;
                            n.receiveShadow = true;
                            if (n.material.map) n.material.map.anisotropy = 16;
                        }
                    });

                    scene.add(tileMesh);

                    const indicator = alphaBet[j] + (i + 1);

                    this.boardGroundArray[i].push({
                        mesh: tileMesh,
                        rowIndex: i,
                        colIndex: j,
                        indicator: indicator,
                        color: (i + j) % 2 ? lightTone : darkTone,
                    })

                    const piece = this.props.game.board.configuration.pieces[indicator];

                    const axis = new THREE.Vector3(0, 1, 0);

                    if (piece) {
                        var mesh = null;

                        switch (piece) {
                            case 'P':
                                mesh = gltfArray[1].scene.clone();
                                mesh.rotation.y = Math.PI;
                                break;
                            case 'p':
                                mesh = gltfArray[1].scene.clone();
                                break;
                            case 'N':
                                mesh = gltfArray[2].scene.clone();
                                mesh.rotateOnAxis(axis, Math.PI);
                                break;
                            case 'n':
                                mesh = gltfArray[2].scene.clone();
                                break;
                            case 'B':
                                mesh = gltfArray[3].scene.clone();
                                mesh.rotateOnAxis(axis, Math.PI);
                                break;
                            case 'b':
                                mesh = gltfArray[3].scene.clone();
                                break;
                            case 'R':
                                mesh = gltfArray[4].scene.clone();
                                mesh.rotateOnAxis(axis, Math.PI);
                                break;
                            case 'r':
                                mesh = gltfArray[4].scene.clone();
                                break;
                            case 'Q':
                                mesh = gltfArray[5].scene.clone();
                                mesh.rotateOnAxis(axis, Math.PI);
                                break;
                            case 'q':
                                mesh = gltfArray[7].scene.clone();
                                break;
                            case 'K':
                                mesh = gltfArray[8].scene.clone();
                                mesh.rotateOnAxis(axis, Math.PI);
                                break;
                            case 'k':
                                mesh = gltfArray[6].scene.clone();
                                break;
                            default:
                                mesh = gltfArray[1].scene.clone();
                        }

                        const modelPosition = getMeshPosition(i, j);

                        mesh.position.set(modelPosition.x, modelPosition.y, modelPosition.z);
                        mesh.scale.set(modelSize, modelSize, modelSize);
                        scene.add(mesh);

                        if (piece === piece.toUpperCase()) {
                            whiteTeamObjects.push(mesh)
                        } else {
                            blackTeamObjects.push(mesh)
                        }
                        //TODO: tag piece by name
                        if (piece === piece.toUpperCase()) {
                            mesh.traverse(n => {
                                if (n.isMesh) {
                                    const material = new THREE.MeshStandardMaterial({
                                        color: '#d29868',
                                        roughness: 0.3,
                                        metalness: 0.2,
                                        side: THREE.DoubleSide,
                                    });
                                    n.material = material
                                }
                            });

                        } else {
                            mesh.traverse(n => {
                                if (n.isMesh) {
                                    const material = new THREE.MeshStandardMaterial({
                                        color: '#0e191f',
                                        roughness: 0.3,
                                        metalness: 0.2,
                                        side: THREE.DoubleSide,
                                    });
                                    n.material = material
                                }
                            });
                        }

                        redOutlinePass.selectedObjects = whiteTeamObjects;
                        blueOutlinePass.selectedObjects = blackTeamObjects;

                        mesh.children[0].traverse(n => {
                            if (n.isMesh) {
                                n.castShadow = true;
                                n.receiveShadow = true;
                                if (n.material.map) n.material.map.anisotropy = 16;
                            }
                        });

                        const temp = {};
                        temp.mesh = mesh;
                        temp.pieceType = piece;
                        temp.rowIndex = i;
                        temp.colIndex = j;
                        this.boardPiecesArray.push(temp);
                    }
                }
            }

            renderer.domElement.addEventListener('mousedown', mouseDownAction);
            renderer.domElement.addEventListener('mousemove', mouseMoveAction);

            console.error('load finished!');

            if (this.props.mode === gameModes['P2P']) {
                this.socket = this.props.socket;

                if (this.props.roomId && this.props.friendMatch) {
                    this.setState({
                        roomId: this.props.roomId,
                        showInviteModal: true,
                    });
                }

                this.socket.emit(socketEvents['CS_Ready'], { walletAddress: this.props.wallet });

                this.setState({
                    waitingModalTitle: 'Waiting for players',
                })

                this.socket.on(socketEvents['SC_GameStarted'], this.handleGameStarted.bind(this));
                this.socket.on(socketEvents['SC_ChangeTurn'], this.handleChangeTurn.bind(this));
                this.socket.on(socketEvents['SC_PlayerLogOut'], this.handlePlayerLogOut.bind(this));
                this.socket.on(socketEvents['SC_ForceExit'], this.handleForceExit.bind(this));
                this.socket.on(socketEvents['SC_SelectPiece'], this.handleSelectPiece.bind(this));
                this.socket.on(socketEvents['SC_PawnTransform'], this.handlePawnTransform.bind(this));
                this.socket.on(socketEvents['SC_PerformMove'], this.handlePerformMove.bind(this));
                this.socket.on(socketEvents['SC_UnSelectPiece'], this.handleUnSelectPiece.bind(this));
                this.socket.on(socketEvents['SC_RemainingTime'], this.handleRemainingTime.bind(this));
                this.socket.on(socketEvents['SC_ActivateItem'], this.handleActivateItem.bind(this));
                this.socket.on(socketEvents['SC_ItemInfo'], this.handleItemInfo.bind(this));
                this.socket.on(socketEvents['SC_SendDrawRequest'], this.handleSendDrawRequest.bind(this));
                this.socket.on(socketEvents['SC_DrawMatch'], this.handleDrawMatch.bind(this));
            } else {
                this.setState({
                    showWaitingModal: false,
                })
                // animate every frame
                animate();

                if (this.props.mode === gameModes['P2E'] && this.props.side === 'black') {
                    aiMoveAction(this.props.aiLevel);
                }

                if (this.props.mode === gameModes['P2E']) {
                    this.setState({
                        myTurn: this.props.side === this.props.game.board.configuration.turn
                    })

                    const aiNames = [
                        'AI MonKey',
                        'Beginner',
                        'Intermediate',
                        'Advanced'
                    ];

                    this.setState({
                        opponentName: aiNames[this.props.aiLevel]
                    })


                    this.startNewTimer();
                }
            }
        })

        const self = this;
        var mouseDownAction = function (event) {
            // event.preventDefault();

            if (self.props.mode === gameModes['P2P'] && self.currentPlayer !== self.socket.id) {
                return;
            } else if (self.props.mode === gameModes['P2E'] && self.props.game.board.configuration.turn !== self.props.side) {
                return;
            }

            // detect the collider
            var raycaster = new THREE.Raycaster();
            var mouse = new THREE.Vector2();

            mouse.x = ((event.clientX - (window.innerWidth - renderer.domElement.clientWidth) / 2) / renderer.domElement.clientWidth) * 2 - 1;
            mouse.y = - ((event.clientY - (window.innerHeight - renderer.domElement.clientHeight) / 2) / renderer.domElement.clientHeight) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);

            if (self.state.currentItem && self.state.currentItem !== heroItems['jumpyShoe']) {
                for (let i = 0; i < self.boardGroundArray.length; i++) {
                    for (let j = 0; j < self.boardGroundArray.length; j++) {
                        const intersect = raycaster.intersectObject(self.boardGroundArray[i][j].mesh);
                        if (intersect.length > 0) {    // select on the board cell
                            const effectArray = [];

                            if (self.state.currentItem === heroItems['iceWall']) {
                                for (let t = -1; t <= 1; t++) {
                                    if (self.boardGroundArray[i][j + t]) {
                                        effectArray.push(getFenFromMatrixIndex(self.boardGroundArray[i][j + t].rowIndex, self.boardGroundArray[i][j + t].colIndex));
                                    }
                                }
                            }

                            if (self.state.currentItem === heroItems['petrify']) {
                                effectArray.push(getFenFromMatrixIndex(self.boardGroundArray[i][j].rowIndex, self.boardGroundArray[i][j].colIndex));
                            }

                            const data = {
                                effectArray,
                                type: self.state.currentItem
                            }
                            self.socket.emit(socketEvents['CS_ActivateItem'], data);
                        }
                    }
                }

                self.setState({ currentItem: null });
                if (self.currentMouseMeshes) {
                    self.currentMouseMeshes.forEach((item) => {
                        scene.remove(item);
                    });

                    self.currentMouseMeshes = [];
                }
                return;
            }

            // only can select own chess pieces
            const myPiecesArray = self.boardPiecesArray.filter(item => {
                if (self.props.mode === gameModes['practise']) {
                    return true;
                } else if (self.props.mode === gameModes['P2E']) {
                    return (self.props.side === 'white' && item.pieceType === item.pieceType.toUpperCase())
                        || (self.props.side === 'black' && item.pieceType !== item.pieceType.toUpperCase());
                } else if (self.props.mode === gameModes['P2P']) {
                    return (self.side === 'white' && item.pieceType === item.pieceType.toUpperCase())
                        || (self.side === 'black' && item.pieceType !== item.pieceType.toUpperCase());
                }
                return false;
            });

            for (let i = 0; i < myPiecesArray.length; i++) {
                const intersect = raycaster.intersectObject(myPiecesArray[i].mesh);

                if (intersect.length > 0) {
                    if (self.props.mode === gameModes['P2P']) {
                        const fen = getFenFromMatrixIndex(myPiecesArray[i].rowIndex, myPiecesArray[i].colIndex);
                        self.socket.emit(socketEvents['CS_SelectPiece'], { fen, currentItem: self.state.currentItem });
                    } else {
                        // TODO : this mesh has been clicked
                        self.selectPiece(myPiecesArray[i]);

                        const indicator = getFenFromMatrixIndex(myPiecesArray[i].rowIndex, myPiecesArray[i].colIndex);
                        self.possibleMoves = self.props.game.moves(indicator);
                    }
                    return;
                }
            }

            // TODO : check if select move possible position 
            if (self.selectedPiece) {
                for (let i = 0; i < self.possibleMoves.length; i++) {
                    const groundIndex = getMatrixIndexFromFen(self.possibleMoves[i]);
                    const groundMesh = self.boardGroundArray[groundIndex.rowIndex][groundIndex.colIndex].mesh;
                    const intersect = raycaster.intersectObject(groundMesh);

                    if (intersect.length > 0) {    // selected the possible move points
                        const from = getFenFromMatrixIndex(self.selectedPiece.rowIndex, self.selectedPiece.colIndex);
                        const to = getFenFromMatrixIndex(groundIndex.rowIndex, groundIndex.colIndex);
                        if (self.props.mode === gameModes['P2P']) {
                            self.socket.emit(socketEvents['CS_PerformMove'], { from, to });
                        } else {
                            // move in game engine
                            const res = {}; res[from] = to;

                            performMove(res);

                            self.selectedPiece = null;

                            // TODO : AI move action
                            if (self.props.mode === gameModes['P2E'] && !self.checkIfFinished() && !self.state.pawnTransProps) {
                                aiMoveAction(self.props.aiLevel);
                            }
                        }
                        return;
                    }
                }
            }

            // TODO : none selected
            if (self.selectedPiece) {
                if (self.props.mode === gameModes['P2P']) {
                    self.socket.emit(socketEvents['CS_UnSelectPiece']);
                } else {
                    self.selectedPiece.mesh.position.y = self.selectedPiece.currentY;
                    self.selectedPiece = null;
                }
            }
        };

        var mouseMoveAction = function (event) {
            event.preventDefault();
            if (self.state && self.state.currentItem !== undefined) {
                // detect the collider
                var raycaster = new THREE.Raycaster();
                var mouse = new THREE.Vector2();

                mouse.x = ((event.clientX - (window.innerWidth - renderer.domElement.clientWidth) / 2) / renderer.domElement.clientWidth) * 2 - 1;
                mouse.y = - ((event.clientY - (window.innerHeight - renderer.domElement.clientHeight) / 2) / renderer.domElement.clientHeight) * 2 + 1;

                raycaster.setFromCamera(mouse, camera);

                for (let i = 0; i < self.boardGroundArray.length; i++) {
                    for (let j = 0; j < self.boardGroundArray[i].length; j++) {
                        const intersect = raycaster.intersectObject(self.boardGroundArray[i][j].mesh);

                        if (intersect.length > 0) {
                            if (self.state.currentItem === heroItems['iceWall']) {
                                for (let t = -1; t <= 1; t++) {
                                    const activeBoard = self.boardGroundArray[i][j + t];
                                    if (!activeBoard) {
                                        self.currentMouseMeshes[t + 1].position.set(100, 100, 100);
                                    } else {
                                        const position = getMeshPosition(activeBoard.rowIndex, activeBoard.colIndex);
                                        const pieceIndex = self.boardPiecesArray.findIndex((item) => item.rowIndex === activeBoard.rowIndex && item.colIndex === activeBoard.colIndex);

                                        self.currentMouseMeshes[t + 1].children[0].material = self.currentMouseMeshes[t + 1].children[0].material.clone();
                                        self.currentMouseMeshes[t + 1].material = self.currentMouseMeshes[t + 1].children[0].material;

                                        if (pieceIndex === -1) {
                                            self.currentMouseMeshes[t + 1].material.color = new THREE.Color('#50d760');
                                        } else {
                                            self.currentMouseMeshes[t + 1].material.color = new THREE.Color('#d75050');
                                        }

                                        self.currentMouseMeshes[t + 1].position.set(position.x + 0.1, 1, position.z + 0.06 - 0.5);
                                    }
                                }
                            }

                            if (self.state.currentItem === heroItems['petrify']) {
                                const activeBoard = self.boardGroundArray[i][j];
                                const position = getMeshPosition(activeBoard.rowIndex, activeBoard.colIndex);
                                const pieceIndex = self.boardPiecesArray.findIndex((item) =>
                                    item.rowIndex === activeBoard.rowIndex
                                    && item.colIndex === activeBoard.colIndex
                                    && item.pieceType !== 'Q'
                                    && item.pieceType !== 'q'
                                    && item.pieceType !== 'K'
                                    && item.pieceType !== 'k'
                                );

                                self.currentMouseMeshes[0].children[0].material = self.currentMouseMeshes[0].children[0].material.clone();
                                self.currentMouseMeshes[0].material = self.currentMouseMeshes[0].children[0].material;

                                if (pieceIndex === -1) {
                                    self.currentMouseMeshes[0].material.color = new THREE.Color('#d75050');
                                } else {
                                    self.currentMouseMeshes[0].material.color = new THREE.Color('#50d760');
                                }

                                self.currentMouseMeshes[0].position.set(position.x, 0.6, position.z);
                            }

                            return;
                        }
                    }
                }
            }
        }

        var aiMoveAction = (level) => {
            const thinkingTime = 1; // AI thinking time

            setTimeout(() => {
                if (this.checkIfFinished())
                    return;

                const result = aiMove(this.props.game.board.configuration, level);

                performMove(result);
            }, 1000 * thinkingTime);
        }
        this.aiMoveAction = aiMoveAction;

        var movePiece = (piece, rowIndex, colIndex) => {
            piece.rowIndex = rowIndex;
            piece.colIndex = colIndex;

            const position = getMeshPosition(rowIndex, colIndex);

            piece.mesh.position.y = position.y;

            piece.moveAnim = {
                target: position,
                speed: {
                    x: (position.x - piece.mesh.position.x) / pieceMoveSpeed,
                    z: (position.z - piece.mesh.position.z) / pieceMoveSpeed,
                }
            }
        }
        this.movePiece = movePiece;

        var performMove = (moveResult) => {
            const from = Object.keys(moveResult)[0];
            const to = moveResult[from];

            const fromMatrixIndex = getMatrixIndexFromFen(from);
            const toMatrixIndex = getMatrixIndexFromFen(to);

            // check chese piece on the target position: eat action performed at that time
            const toIndex = this.boardPiecesArray.findIndex((item) => item.rowIndex === toMatrixIndex.rowIndex && item.colIndex === toMatrixIndex.colIndex);

            if (toIndex !== -1) {
                scene.remove(this.boardPiecesArray[toIndex].mesh);
                this.boardPiecesArray.splice(toIndex, 1);
            }

            // move chese piece to the target position
            const fromIndex = this.boardPiecesArray.findIndex((item) => item.rowIndex === fromMatrixIndex.rowIndex && item.colIndex === fromMatrixIndex.colIndex);

            if (fromIndex !== -1) {
                movePiece(this.boardPiecesArray[fromIndex], toMatrixIndex.rowIndex, toMatrixIndex.colIndex);
            }


            // check if king special move case
            if (this.props.game.board.configuration.turn === 'white') {
                if (this.boardPiecesArray[fromIndex].pieceType === 'K' && to === 'C1' && this.props.game.board.configuration.castling.whiteLong) {
                    const matrixIndex = getMatrixIndexFromFen('A1');
                    const rook = this.boardPiecesArray.filter((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);
                    const targetIndex = getMatrixIndexFromFen('D1');

                    movePiece(rook[0], targetIndex.rowIndex, targetIndex.colIndex);
                } else if (this.boardPiecesArray[fromIndex].pieceType === 'K' && to === 'G1' && this.props.game.board.configuration.castling.whiteShort) {
                    const matrixIndex = getMatrixIndexFromFen('H1');
                    const rook = this.boardPiecesArray.filter((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);
                    const targetIndex = getMatrixIndexFromFen('F1');

                    movePiece(rook[0], targetIndex.rowIndex, targetIndex.colIndex);
                }
            } else if (this.props.game.board.configuration.turn === 'black') {
                if (this.boardPiecesArray[fromIndex].pieceType === 'k' && to === 'C8' && this.props.game.board.configuration.castling.blackLong) {
                    const matrixIndex = getMatrixIndexFromFen('A8');
                    const rook = this.boardPiecesArray.filter((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);
                    const targetIndex = getMatrixIndexFromFen('D8');

                    movePiece(rook[0], targetIndex.rowIndex, targetIndex.colIndex);
                } else if (this.boardPiecesArray[fromIndex].pieceType === 'k' && to === 'G8' && this.props.game.board.configuration.castling.blackShort) {
                    const matrixIndex = getMatrixIndexFromFen('H8');
                    const rook = this.boardPiecesArray.filter((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);
                    const targetIndex = getMatrixIndexFromFen('F8');

                    movePiece(rook[0], targetIndex.rowIndex, targetIndex.colIndex);
                }
            }


            // TODO : check if pawn arrived last spuare
            const currentTurn = this.props.game.board.configuration.turn;
            if ((currentTurn === 'white' && this.boardPiecesArray[fromIndex].pieceType === 'P' && this.boardPiecesArray[fromIndex].rowIndex === 7)
                || (currentTurn === 'black' && this.boardPiecesArray[fromIndex].pieceType === 'p' && this.boardPiecesArray[fromIndex].rowIndex === 0)
            ) {
                if (this.props.mode === gameModes['P2E'] && this.props.side !== currentTurn) { // AI turn
                    const type = currentTurn === 'white' ? 'Q' : 'q';

                    this.boardPiecesArray[fromIndex].pieceType = type;

                    scene.remove(this.boardPiecesArray[fromIndex].mesh);

                    this.boardPiecesArray[fromIndex].mesh = this.getTargetMesh(type);
                    const position = getMeshPosition(this.boardPiecesArray[fromIndex].rowIndex, this.boardPiecesArray[fromIndex].colIndex);
                    this.boardPiecesArray[fromIndex].mesh.position.set(position.x, position.y, position.z);
                    this.boardPiecesArray[fromIndex].mesh.scale.set(modelSize, modelSize, modelSize);
                    this.boardPiecesArray[fromIndex].mesh.rotation.y = type === type.toUpperCase() ? Math.PI : 0;

                    scene.add(this.boardPiecesArray[fromIndex].mesh);
                } else {
                    if (this.timeInterval)
                        clearInterval(this.timeInterval);

                    this.setState({ showPieceSelectModal: true });
                    this.setState({
                        pawnTransProps: {
                            fromIndex,
                            from,
                            to
                        }
                    })

                    return;
                }
            }


            this.props.game.move(from, to);

            if (this.props.mode === gameModes['P2E']) {
                this.setState({
                    myTurn: this.props.side === this.props.game.board.configuration.turn
                })

                this.startNewTimer();
            }
        }
        this.performMove = performMove;

        // render every frame
        var animate = function () {
            // Check if component is still mounted before rendering
            if (!self._isMounted || self._animationStopped) {
                return;
            }

            if (self.isDrawMatch) {
                return;
            }

            if (self.moveFinished()) {
                if (self.props.mode === gameModes['P2P'] && self.isFinished) {
                    if (self.side !== self.currentTurn) {
                        // I won!
                        self.setState({
                            showVictoryModal: true,
                            showLoseModal: false,
                            winnerWallet: self.state.myWallet, // I am the winner
                        });

                        if (!self.props.friendMatch) {
                            window.localStorage.setItem("wins", parseInt(self.state.numConsecutiveWins) + 1)

                            if (window.localStorage.getItem("chance") == null | window.localStorage.getItem("chance") == "1") self.determineIfHasBonus();
                        }
                    } else {
                        // I lost
                        self.setState({
                            showVictoryModal: false,
                            showLoseModal: true,
                            winnerWallet: self.state.opponentWallet, // Opponent is the winner
                        });
                        console.error("loser")
                        if (!self.props.friendMatch) {
                            window.localStorage.setItem("chance", 0)
                            window.localStorage.setItem("wins", 0)
                        }
                    }
                    self._animationStopped = true;
                    return;
                } else if (self.checkIfFinished()) {
                    // P2E (vs Computer) mode
                    const AI_PLACEHOLDER_ADDRESS = '5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY'; // AI placeholder
                    const playerWon = self.props.side !== self.props.game.board.configuration.turn;

                    if (playerWon) {
                        // Player won against computer
                        self.setState({
                            showVictoryModal: true,
                            showLoseModal: false,
                            winnerWallet: self.state.myWallet,
                            opponentWallet: AI_PLACEHOLDER_ADDRESS,
                        });

                    } else {
                        // Computer won
                        self.setState({
                            showVictoryModal: false,
                            showLoseModal: true,
                            winnerWallet: AI_PLACEHOLDER_ADDRESS,
                            opponentWallet: AI_PLACEHOLDER_ADDRESS,
                        });
                    }

                    // Call endGame on blockchain if we have a gameId
                    if (self.state.gameId && self.state.betAmount > 0) {
                        console.log('🏁 Calling blockchain endGame...', {
                            gameId: self.state.gameId,
                            playerWon
                        });

                        endGame(self.state.myWallet, self.state.gameId, playerWon)
                            .then(result => {
                                if (result.success) {
                                    console.log('✅ Game result recorded on blockchain');
                                } else {
                                    console.error('❌ Failed to record game result:', result.error);
                                }
                            })
                            .catch(error => {
                                console.error('❌ Error calling endGame:', error);
                            });
                    }

                    if (self.timeInterval)
                        clearInterval(self.timeInterval);

                    self._animationStopped = true;
                    return;
                }
            }

            // TODO : Camera Target Update
            // controls.target.set( orbitControlProps.target.x, orbitControlProps.target.y, orbitControlProps.target.z );
            controls.update();
            //camera.lookAt( orbitControlProps.target.x, orbitControlProps.target.y, orbitControlProps.target.z );

            // TODO : Selected Piece Animation
            if (self.selectedPiece) {
                const maxHeight = 0.3;
                const speed = 0.05;
                if (self.selectedPiece.mesh.position.y > self.selectedPiece.currentY + maxHeight || self.selectedPiece.mesh.position.y < self.selectedPiece.currentY) {
                    self.selectedPiece.animateDirection = -self.selectedPiece.animateDirection;
                }
                self.selectedPiece.mesh.position.y += self.selectedPiece.animateDirection * speed;
            }


            // TODO : board ground settings
            // TODO : clear board ground color
            for (let i = 0; i < boardSize; i++) {
                for (let j = 0; j < boardSize; j++) {
                    self.boardGroundArray[i][j].mesh.material.color.setStyle(self.boardGroundArray[i][j].color);
                }
            }

            // TODO : show last move history
            let toHistory, fromHistory;
            if (self.props.mode === gameModes['P2P']) {
                if (self.lastMoveHistory) {
                    toHistory = self.lastMoveHistory['to'];
                    fromHistory = self.lastMoveHistory['from'];

                    const toMatrixIndex = getMatrixIndexFromFen(toHistory);
                    self.boardGroundArray[toMatrixIndex.rowIndex][toMatrixIndex.colIndex].mesh.material.color.setStyle(historyTone);

                    const fromMatrixIndex = getMatrixIndexFromFen(fromHistory);
                    self.boardGroundArray[fromMatrixIndex.rowIndex][fromMatrixIndex.colIndex].mesh.material.color.setStyle(historyTone);
                }
            } else {
                if (self.props.game.board.history.length > 0) {
                    toHistory = self.props.game.board.history.slice(-1)[0]['to'];
                    fromHistory = self.props.game.board.history.slice(-1)[0]['from'];

                    const toMatrixIndex = getMatrixIndexFromFen(toHistory);
                    self.boardGroundArray[toMatrixIndex.rowIndex][toMatrixIndex.colIndex].mesh.material.color.setStyle(historyTone);

                    const fromMatrixIndex = getMatrixIndexFromFen(fromHistory);
                    self.boardGroundArray[fromMatrixIndex.rowIndex][fromMatrixIndex.colIndex].mesh.material.color.setStyle(historyTone);
                }
            }

            // TODO : show danger for king
            if (self.props.mode === gameModes['P2P'] && self.dangerKing && (self.dangerKing['K'] || self.dangerKing['k'])) {
                const pieceType = self.dangerKing['K'] ? 'K' : 'k';
                const kIndex = self.boardPiecesArray.findIndex((item) => item.pieceType === pieceType);
                if (kIndex !== -1) {
                    const rowIndex = self.boardPiecesArray[kIndex].rowIndex;
                    const colIndex = self.boardPiecesArray[kIndex].colIndex;

                    self.boardGroundArray[rowIndex][colIndex].mesh.material.color.setStyle(dangerTone);
                }
            } else {
                const pieceType = self.props.game.board.getPlayingColor() === 'white' ? 'K' : 'k';

                const kIndex = self.boardPiecesArray.findIndex((item) => item.pieceType === pieceType);
                const rowIndex = self.boardPiecesArray[kIndex].rowIndex;
                const colIndex = self.boardPiecesArray[kIndex].colIndex;

                const pointer = getFenFromMatrixIndex(rowIndex, colIndex);
                if (self.props.game.board.isPieceUnderAttack(pointer)) {
                    self.boardGroundArray[rowIndex][colIndex].mesh.material.color.setStyle(dangerTone);
                }
            }

            // TODO : show move possible grounds
            if (self.selectedPiece && self.possibleMoves) {
                self.possibleMoves.forEach((pos) => {
                    const matrixIndex = getMatrixIndexFromFen(pos);

                    self.boardGroundArray[matrixIndex.rowIndex][matrixIndex.colIndex].mesh.material.color.setStyle(selectTone);
                });
            }

            // TODO : piece move animation
            self.boardPiecesArray.forEach((item) => {
                if (item.moveAnim && !isSamePoint(item.moveAnim.target, item.mesh.position)) {
                    item.mesh.position.x += item.moveAnim.speed.x;
                    item.mesh.position.z += item.moveAnim.speed.z;

                    const preX = item.moveAnim.speed.x > 0 ? 1 : -1;
                    const preZ = item.moveAnim.speed.z > 0 ? 1 : -1;

                    if (preX * item.mesh.position.x >= preX * item.moveAnim.target.x) {
                        item.mesh.position.x = item.moveAnim.target.x;
                    }
                    if (preZ * item.mesh.position.z >= preZ * item.moveAnim.target.z) {
                        item.mesh.position.z = item.moveAnim.target.z;
                    }
                }
            });

            requestAnimationFrame(animate);
            // render composer effect
            renderer.render(scene, camera);
            // composer.render();
        };
        this.animate = animate;
    }
    componentWillUnmount() {
        console.log('🛑 GameScene unmounting - stopping game...');

        this._isMounted = false; // Prevent memory leaks
        this._animationStopped = true; // Stop animation loop

        // Clear timer to prevent memory leaks
        if (this.timeInterval) {
            clearInterval(this.timeInterval);
            this.timeInterval = null;
        }

        // Remove browser back button listener
        window.removeEventListener('popstate', this.handleBrowserBack);

        // Cleanup Three.js scene if it exists
        if (this.scene) {
            // Dispose of geometries and materials to free memory
            this.scene.traverse((object) => {
                if (object.geometry) {
                    object.geometry.dispose();
                }
                if (object.material) {
                    if (Array.isArray(object.material)) {
                        object.material.forEach(material => material.dispose());
                    } else {
                        object.material.dispose();
                    }
                }
            });
        }

        if (!this.socket)
            return;

        this.socket.off(socketEvents['SC_RoomCreated'], this.handleRoomCreated.bind(this));
        this.socket.off(socketEvents['SC_GameStarted'], this.handleGameStarted.bind(this));
        this.socket.off(socketEvents['SC_ChangeTurn'], this.handleChangeTurn.bind(this));
        this.socket.off(socketEvents['SC_PlayerLogOut'], this.handlePlayerLogOut.bind(this));
        this.socket.off(socketEvents['SC_ForceExit'], this.handleForceExit.bind(this));
        this.socket.off(socketEvents['SC_SelectPiece'], this.handleSelectPiece.bind(this));
        this.socket.off(socketEvents['SC_PawnTransform'], this.handlePawnTransform.bind(this));
        this.socket.off(socketEvents['SC_PerformMove'], this.handlePerformMove.bind(this));
        this.socket.off(socketEvents['SC_UnSelectPiece'], this.handleUnSelectPiece.bind(this));
        this.socket.off(socketEvents['SC_RemainingTime'], this.handleRemainingTime.bind(this));
        this.socket.off(socketEvents['SC_ActivateItem'], this.handleActivateItem.bind(this));
        this.socket.off(socketEvents['SC_ItemInfo'], this.handleItemInfo.bind(this));

        this.socket.close();
    }


    /************************************************************************************* */
    // Vara Network Wallet Functions

    addWalletListener = () => {
        // Vara/Polkadot wallets don't have the same event listeners as MetaMask
        // We check wallet connection status when needed instead
        console.log("Vara wallet listener initialized");
    }

    connectWalletPressed = async () => {
        let walletResponse = await connectWallet();
        this.setState({
            status: walletResponse.status,
            wallet: walletResponse.success ? walletResponse.address : "",
        })
    }

    makeDeposit = async (roomId) => {
        // TODO: Implement Vara smart contract deposit
        // This will be implemented when your Vara smart contract is deployed

        let amount = 0;
        switch (this.props.roomName) {
            case "Classic Room":
                amount = 0;
                break;
            case "Silver Room":
                amount = 5; // VARA
                break;
            case "Gold Room":
                amount = 10; // VARA
                break;
            case "Platinum Room":
                amount = 20; // VARA
                break;
            case "Diamond Room":
                amount = 50; // VARA
                break;
            default:
        }

        console.log(`[Vara] Deposit ${amount} ${networkConfig.symbol} for room ${roomId}`);
        console.log(`[Vara] Wallet: ${this.props.wallet}`);

        // Placeholder - will call Vara smart contract when deployed
        // For now, return success for Classic Room (free)
        if (amount === 0) {
            return true;
        }

        // TODO: Call Vara smart contract
        // const signer = await getSigner(this.props.wallet);
        // ... implement Vara contract interaction

        return true; // Placeholder
    }

    calcBonus = (wins) => {
        if (wins == 3) return 50;
        else if (wins == 5) return 100;
        else if (wins == 10) return 300;
        else return 0;
    }

    calcRefundAmount = (roomName) => {
        let amount;
        switch (roomName) {
            case "Silver Room":
                amount = 50;
                break;
            case "Gold Room":
                amount = 100;
                break;
            case "Platinum Room":
                amount = 200;
                break;
            case "Diamond Room":
                amount = 500;
                break;
            default:
        }

        return amount;
    }

    getStartTimeOfDay = async () => {
        // TODO: Implement with Vara smart contract
        // For now, use local storage timestamp
        let startTimeOfDay = window.localStorage.getItem("startTimeOfDay") || Date.now();
        console.log("startTimeOfDay: ", startTimeOfDay);

        this.setState({
            startTimeOfDay: parseInt(startTimeOfDay)
        });

        let diffDays = (Date.now() - startTimeOfDay) / (24 * 60 * 60 * 1000);
        if (diffDays >= 1) {
            window.localStorage.setItem("wins", 0);
            window.localStorage.setItem("chance", 1);
            window.localStorage.setItem("startTimeOfDay", Date.now());
        }
    }

    getTax = async () => {
        // TODO: Implement with Vara smart contract
        // For now, use default tax of 2%
        const defaultTax = 2;
        console.log("tax: ", defaultTax);

        if (this._isMounted) {
            this.setState({
                tax: defaultTax
            });
        }
    }

    determineIfHasBonus = async () => {
        // Using local storage for now, will integrate with Vara contract later
        let numConsecutiveWins = window.localStorage.getItem("wins");
        if (numConsecutiveWins == "3" | numConsecutiveWins == "5" | numConsecutiveWins == "10") {
            this.setState({
                numConsecutiveWins,
                bonusReward: this.calcBonus(numConsecutiveWins),
                showClaimModal: true,
            });
        }
    }

    getBonusReward = async () => {
        try {
            // TODO: Implement with Vara smart contract
            let wallet = this.props.wallet ? this.props.wallet : this.state.wallet;
            console.log('[Vara] Claiming bonus reward for wallet:', wallet);
            console.log('[Vara] Consecutive wins:', this.state.numConsecutiveWins);
            console.log('[Vara] Bonus amount:', this.calcBonus(this.state.numConsecutiveWins), networkConfig.symbol);

            // TODO: Call Vara smart contract to claim bonus
            // const signer = await getSigner(wallet);
            // ... implement Vara contract interaction

            // For now, just update local state
            window.localStorage.setItem("lastRewardTime", Date.now());
            this.setState({
                showClaimModal: false
            });

        } catch (e) {
            console.error('[Vara] Error claiming bonus:', e);
            window.localStorage.setItem("lastRewardTime", Date.now());
            this.setState({
                showClaimModal: false
            })
        }
    }

    getWinningRewards = async () => {
        try {
            // TODO: Implement with Vara smart contract
            console.log('[Vara] Claiming winning rewards');
            console.log('[Vara] Room:', this.props.roomName);
            console.log('[Vara] Wallet:', this.props.wallet);

            // TODO: Call Vara smart contract to claim winnings
            // const signer = await getSigner(this.props.wallet);
            // ... implement Vara contract interaction

            // For now, redirect to home
            window.location = '/';
        } catch (e) {
            console.error('[Vara] Error claiming winnings:', e);
            window.location = '/';
        }
    }

    getRefund = async () => {
        try {
            // TODO: Implement with Vara smart contract
            let refundAmount = this.calcRefundAmount(this.props.roomName);
            console.log('[Vara] Requesting refund');
            console.log('[Vara] Amount:', refundAmount, networkConfig.symbol);
            console.log('[Vara] Wallet:', this.props.wallet);

            // TODO: Call Vara smart contract for refund
            // const signer = await getSigner(this.props.wallet);
            // ... implement Vara contract interaction

            // For now, redirect to home
            window.location = '/';
        } catch (e) {
            console.error('[Vara] Error getting refund:', e);
            window.location = '/';
        }
    }

    onClickLLGSymbol = () => {
        if (this.props.roomName != "Classic Room") {
            this.getWinningRewards();
        } else {
            window.location.href = '/';
        }
    }

    onClickClaim = () => {
        if (!this.state.wallet) {
            this.connectWalletPressed();
        }
        else {
            this.getBonusReward();
        }
    }

    onClickRefund = () => {
        this.getRefund();
    }

    onClickDrawHome = () => {
        if (this.props.roomName != "Classic Room") {
            if (this.props.friendMatch != false) {
                window.localStorage.setItem("wins", 0);
                window.localStorage.setItem("chance", 0);
            }
            this.getRefund();
        } else {
            window.location.href = '/';
        }
    }

    handleQuitGame = async () => {
        // Call quitGame on blockchain if we have a gameId (P2E mode with bet)
        if (this.state.gameId && this.state.betAmount > 0) {
            console.log('🚪 Quitting game - calling blockchain...', {
                gameId: this.state.gameId
            });

            try {
                const result = await quitGame(this.state.myWallet, this.state.gameId);
                if (result.success) {
                    console.log('✅ Game quit recorded on blockchain');
                } else {
                    console.error('❌ Failed to record quit:', result.error);
                }
            } catch (error) {
                console.error('❌ Error calling quitGame:', error);
            }
        }
    }

    /************************************************************************************* */

    getWidthHeight(aspect) {
        let width = window.innerWidth;
        let height = window.innerHeight;
        const preWidth = aspect * height;
        if (preWidth > width) {
            height = width / aspect;
        } else {
            width = preWidth;
        }
        return { width: width, height: height };
    }

    checkIfFinished() {
        const moves = this.props.game.moves();
        let totalCount = 0;
        for (const i in moves) {
            totalCount += moves[i].length;
        }

        return totalCount === 0 || this.props.game.board.configuration.isFinished;
    }
    moveFinished() {
        let isFinished = true;
        this.boardPiecesArray.forEach((item) => {
            if (item.moveAnim && !isSamePoint(item.moveAnim.target, item.mesh.position)) {
                isFinished = false;
            }
        })
        return isFinished;
    }
    getTargetMesh(type) {
        let mesh;
        if (type === 'N' || type === 'n') {
            mesh = this.meshArray['knight'].clone();
        }
        if (type === 'B' || type === 'b') {
            mesh = this.meshArray['bishop'].clone();
        }
        if (type === 'R' || type === 'r') {
            mesh = this.meshArray['rook'].clone();
        }
        if (type === 'Q') {
            mesh = this.meshArray['queen'].clone();
        }
        if (type === 'q') {
            mesh = this.meshArray['fox'].clone();
        }
        if (type === type.toUpperCase()) {
            mesh.traverse(n => {
                if (n.isMesh) {
                    const material = new THREE.MeshStandardMaterial({
                        color: '#d29868',
                        roughness: 0.3,
                        metalness: 0.2,
                        side: THREE.DoubleSide,
                    });
                    n.material = material
                }
            });

            this.whiteTeamObjects.push(mesh);
        } else {
            mesh.traverse(n => {
                if (n.isMesh) {
                    const material = new THREE.MeshStandardMaterial({
                        color: '#0e191f',
                        roughness: 0.3,
                        metalness: 0.2,
                        side: THREE.DoubleSide,
                    });
                    n.material = material
                }
            });

            this.blackTeamObjects.push(mesh);
        }
        return mesh
    }
    pawnTransform(type) {
        if (!type || type === '')
            return;

        const currentTurn = this.props.mode === gameModes['P2P'] ? this.currentTurn : this.props.game.board.configuration.turn;
        let pieceType;
        if (type === 'Knight') {
            pieceType = currentTurn === 'white' ? 'N' : 'n';
        } else if (type === 'Bishop') {
            pieceType = currentTurn === 'white' ? 'B' : 'b';
        } else if (type === 'Rook') {
            pieceType = currentTurn === 'white' ? 'R' : 'r';
        } else if (type === 'Queen') {
            pieceType = currentTurn === 'white' ? 'Q' : 'q';
        }

        const targetPiece = this.boardPiecesArray[this.state.pawnTransProps.fromIndex];
        targetPiece.pieceType = pieceType;

        this.scene.remove(targetPiece.mesh);

        targetPiece.mesh = this.getTargetMesh(pieceType);
        const position = getMeshPosition(targetPiece.rowIndex, targetPiece.colIndex);
        targetPiece.mesh.position.set(position.x, position.y, position.z);
        targetPiece.mesh.scale.set(modelSize, modelSize, modelSize);
        targetPiece.mesh.rotation.y = pieceType === pieceType.toUpperCase() ? Math.PI : 0;

        this.scene.add(targetPiece.mesh);

        this.setState({
            showPieceSelectModal: false,
            pawnTransProps: null,
        });

        if (this.props.mode === gameModes['P2P']) {
            this.socket.emit(socketEvents['CS_PawnTransform'], { from: this.state.pawnTransProps.from, to: this.state.pawnTransProps.to, pieceType: pieceType });
        } else {
            this.props.game.move(this.state.pawnTransProps.from, this.state.pawnTransProps.to);
            this.props.game.setPiece(this.state.pawnTransProps.to, pieceType);

            this.setState({
                myTurn: this.props.side === this.props.game.board.configuration.turn
            })

            this.startNewTimer();

            if (this.props.mode === gameModes['P2E']) {    // ai action after select the piece 
                this.aiMoveAction(this.props.aiLevel);
            }
        }
    }

    selectPiece(piece) {
        if (this.selectedPiece) {
            if (this.selectedPiece.mesh.uuid === piece.mesh.uuid) { // TODO : do nothing when reselect the current selected chess piece
                return;
            } else {
                this.selectedPiece.mesh.position.y = this.selectedPiece.currentY;   // TODO : restore height of the old selected piece
            }
        }

        // TODO : select new chess piece
        this.selectedPiece = piece;
        this.selectedPiece.currentY = this.selectedPiece.mesh.position.y;
        this.selectedPiece.animateDirection = 1;
    }

    handleBrowserBack = (event) => {
        // Prevent default back navigation
        event.preventDefault();
        window.history.pushState(null, '', window.location.href);

        // Show quit confirmation dialog
        this.setState({ showConfirmModal: true });
    }

    startNewTimer() {
        if (this.timeInterval)
            clearInterval(this.timeInterval);

        this.setState({
            remainingTime: timeLimit
        })

        const self = this;
        this.timeInterval = setInterval(() => {
            const currentRemaining = self.state.remainingTime;

            if (currentRemaining === 0 && !this.checkIfFinished() && !this.state.pawnTransProps) {
                // Timer ran out - player loses the game
                clearInterval(this.timeInterval);

                const isMyTurn = self.props.side === self.props.game.board.configuration.turn;
                const AI_PLACEHOLDER_ADDRESS = '5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY'; // AI placeholder

                if (isMyTurn) {
                    // Player's time ran out - Player loses by timeout
                    self.setState({
                        showVictoryModal: false,
                        showLoseModal: true,
                        winnerWallet: AI_PLACEHOLDER_ADDRESS,
                        opponentWallet: AI_PLACEHOLDER_ADDRESS,
                    });
                } else {
                    // AI's time ran out - Player wins by timeout
                    self.setState({
                        showVictoryModal: true,
                        showLoseModal: false,
                        winnerWallet: self.state.myWallet,
                        opponentWallet: AI_PLACEHOLDER_ADDRESS,
                    });
                }

                if (this.selectedPiece) {
                    this.selectedPiece.mesh.position.y = this.selectedPiece.currentY;
                    this.selectedPiece = null;
                }

                return;
            }

            if (self._isMounted) {
                self.setState({
                    remainingTime: currentRemaining - 1
                });
            }
        }, 1000);
    }

    selectItem(item) {
        // initialize mouse move meshes
        if (this.currentMouseMeshes) {
            this.currentMouseMeshes.forEach((item) => {
                this.scene.remove(item);
            });
        }
        this.currentMouseMeshes = [];

        if (item === this.state.currentItem) {
            this.setState({ currentItem: null });

            this.socket.emit(socketEvents['CS_CurrentItem'], { currentItem: null });
        } else {
            this.setState({ currentItem: item });

            if (item === heroItems['iceWall']) {
                for (let i = 0; i < 3; i++) {
                    const mesh = this.meshArray['iceWall'].clone();
                    this.currentMouseMeshes.push(mesh);
                    mesh.position.set(1000, 1000, 1000);
                    this.scene.add(mesh);
                }
            } else if (item === heroItems['petrify']) {
                const mesh = this.meshArray['petrify'].clone();
                this.currentMouseMeshes.push(mesh);
                mesh.position.set(1000, 1000, 1000);
                this.scene.add(mesh);
            } else if (item === heroItems['jumpyShoe']) {
                this.socket.emit(socketEvents['CS_CurrentItem'], { currentItem: item });
            }
        }
    }

    setObstacles(obstacleArray) {
        if (this.obstacleMeshes) {
            this.obstacleMeshes.forEach((mesh) => {
                this.scene.remove(mesh);
            })
        }

        this.obstacleMeshes = [];

        obstacleArray.forEach((obstacle) => {
            if (obstacle.type === heroItems['iceWall']) {
                const mesh = this.meshArray['iceWall'].clone();
                const position = getMeshPosition(getMatrixIndexFromFen(obstacle.position)['rowIndex'], getMatrixIndexFromFen(obstacle.position)['colIndex']);
                mesh.position.set(position.x + 0.1, 1, position.z + 0.06 - 0.5);
                this.scene.add(mesh);
                this.obstacleMeshes.push(mesh);
            }
            if (obstacle.type === heroItems['petrify']) {
                const mesh = this.meshArray['petrify'].clone();
                const position = getMeshPosition(getMatrixIndexFromFen(obstacle.position)['rowIndex'], getMatrixIndexFromFen(obstacle.position)['colIndex']);
                mesh.position.set(position.x, 0.6, position.z);
                this.scene.add(mesh);
                this.obstacleMeshes.push(mesh);
            }
        })
    }

    sendDrawRequest() {
        // if( this.state && this.state.canSendDrawRequest ) {
        //     this.setState({
        //         canSendDrawRequest: false,
        //     });

        //     this.socket.emit( socketEvents['CS_SendDrawRequest'] );
        // }
        this.socket.emit(socketEvents['CS_SendDrawRequest']);
    }

    replyDrawRequest(value) {
        this.setState({
            showDrawRequestModal: false
        });

        this.socket.emit(socketEvents['CS_ReplyDrawRequest'], { isAgree: value });
    }

    /**************************************************** Socket Handlers ******************************************************/
    handleRoomCreated(params) {
        this.setState({
            roomId: params.roomId,
            showInviteModal: true,
        });
        // this.connectWalletPressed();
        // this.makeDeposit(params.roomId);
    }

    handleGameStarted(params) {
        this.setState({
            showWaitingModal: false,
            showInviteModal: false,
        });

        const { white, black, players } = params;

        for (let i = 0; i < players.length; i++) {
            if (players[i].socketId !== this.socket.id) {
                this.setState({
                    opponentName: players[i].username,
                    opponentWallet: players[i].walletAddress || null,
                })
            }
        }

        // Track which side we are for blockchain recording
        this.mySide = this.socket.id === white ? 'white' : 'black';

        if (this.socket.id === black) {
            this.camera.position.z = cameraProps.position.z;
        } else if (this.socket.id === white) {
            this.camera.position.z = -cameraProps.position.z;
        }

        this.animate();
    }

    handleChangeTurn(params) {
        this.isFinished = params.isFinished ? true : false;

        this.currentTurn = params.currentTurn;
        this.currentPlayer = params.currentPlayer;

        if (this.currentPlayer === this.socket.id) {
            this.setState({
                myTurn: true,
            })
            this.side = this.currentTurn;
        } else {
            this.side = this.currentTurn === 'white' ? 'black' : 'white';
            this.setState({
                myTurn: false,
            })
        }

        this.dangerKing = params.dangerKing;
        this.lastMoveHistory = params.lastMoveHistory;

        if (params.randomItems) {
            if (this.itemMeshes) {
                for (let i = 0; i < this.itemMeshes.length; i++) {
                    this.scene.remove(this.itemMeshes[i].mesh);
                }
            }

            this.randomItems = params.randomItems;

            this.itemMeshes = [];
            this.randomItems.forEach((item) => {
                const newMesh = {};
                newMesh.position = item.position;
                newMesh.type = item.type;

                if (newMesh.type !== heroItems['thunderstorm']) {
                    let texture;
                    if (newMesh.type === heroItems['iceWall']) {
                        texture = new THREE.TextureLoader().load(iceWall);
                    } else if (newMesh.type === heroItems['petrify']) {
                        texture = new THREE.TextureLoader().load(petrify);
                    } else if (newMesh.type === heroItems['jumpyShoe']) {
                        texture = new THREE.TextureLoader().load(jumpyShoe);
                    } else if (newMesh.type === heroItems['springPad']) {
                        texture = new THREE.TextureLoader().load(springPad);
                    } else if (newMesh.type === heroItems['thunderstorm']) {
                        texture = new THREE.TextureLoader().load(thunderstorm);
                    }

                    const itemGeo = new THREE.PlaneBufferGeometry(0.8, 0.8, 100, 100)
                    const itemMaterial = new THREE.MeshStandardMaterial({
                        side: THREE.DoubleSide,
                        roughness: 1,
                        metalness: 0,
                        refractionRatio: 0,
                        map: texture,
                        transparent: true,
                    });
                    const itemMesh = new THREE.Mesh(itemGeo, itemMaterial);

                    itemMesh.rotateX(ang2Rad(this.side === 'white' ? -90 : 90));
                    itemMesh.rotateY(ang2Rad(this.side === 'white' ? 0 : 180));

                    const itemIndex = getMatrixIndexFromFen(newMesh.position);
                    itemMesh.position.set(itemIndex.colIndex * tileSize - tileSize * 3.5, 0.6, -(itemIndex.rowIndex * tileSize - tileSize * 3.5));

                    this.scene.add(itemMesh);

                    newMesh.mesh = itemMesh;

                    this.itemMeshes.push(newMesh);
                }
            })
        }

        if (params.userItems) {
            const myItems = params.userItems[this.socket.id];
            this.setState({
                myItems: myItems
            });
        }

        if (params.obstacleArray) {
            this.setObstacles(params.obstacleArray)
        }

        this.setState({ currentItem: null });
        if (this.currentMouseMeshes) {
            this.currentMouseMeshes.forEach((item) => {
                this.scene.remove(item);
            });
        }

        if (this.selectedPiece) {
            this.selectedPiece.mesh.position.y = this.selectedPiece.currentY;
            this.selectedPiece = null;
        }
        this.possibleMoves = [];
        console.error(params);
    }

    handleSelectPiece(params) {
        const { fen, possibleMoves } = params;

        const matrixIndex = getMatrixIndexFromFen(fen);
        const meshIndex = this.boardPiecesArray.findIndex((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);

        this.selectPiece(this.boardPiecesArray[meshIndex]);

        if (this.side === this.currentTurn) {
            this.possibleMoves = possibleMoves;
        }
    }

    handlePlayerLogOut(params) {
        const username = params.username;

        // this.setState({
        //     showLeaveNotificationModal: true,
        //     showLeaveNotificationMessage: username + ' logged out!'
        // });

        this.isFinished = true;
        this.side = !this.currentTurn;
    }

    handleForceExit(params) {
        // TODO : Redirect to the frist page or etc
        this.setState({
            showLeaveNotificationModal: true,
            showLeaveNotificationMessage: params.message
        });

        // this.isFinished = true;
    }

    handlePawnTransform(params) {
        if (this.side !== this.currentTurn)
            return;

        const { from, to } = params;

        const matrixIndex = getMatrixIndexFromFen(from);
        const fromIndex = this.boardPiecesArray.findIndex(item => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);

        this.setState({ showPieceSelectModal: true });
        this.setState({
            pawnTransProps: {
                fromIndex,
                from,
                to
            }
        });
    }

    handlePerformMove(params) {
        const { from, to, castling, pieceType, enPassant } = params;

        const fromMatrixIndex = getMatrixIndexFromFen(from);
        const toMatrixIndex = getMatrixIndexFromFen(to);

        // check chese piece on the target position: eat action performed at that time
        const toIndex = this.boardPiecesArray.findIndex((item) => item.rowIndex === toMatrixIndex.rowIndex && item.colIndex === toMatrixIndex.colIndex);

        if (toIndex !== -1) {
            this.scene.remove(this.boardPiecesArray[toIndex].mesh);
            this.boardPiecesArray.splice(toIndex, 1);
        }

        // move chese piece to the target position
        const fromIndex = this.boardPiecesArray.findIndex((item) => item.rowIndex === fromMatrixIndex.rowIndex && item.colIndex === fromMatrixIndex.colIndex);

        // enpassant case
        if (fromIndex !== -1 && (this.boardPiecesArray[fromIndex].pieceType === 'p' || this.boardPiecesArray[fromIndex].pieceType === 'P') && to === enPassant) {
            const targetMatrixIndex = { ...toMatrixIndex };
            if (this.currentTurn === 'white') {
                targetMatrixIndex.rowIndex -= 1;
            } else {
                targetMatrixIndex.rowIndex += 1;
            }

            const targetIndex = this.boardPiecesArray.findIndex((item) => item.rowIndex === targetMatrixIndex.rowIndex && item.colIndex === targetMatrixIndex.colIndex);
            if (targetIndex !== -1) {
                this.scene.remove(this.boardPiecesArray[targetIndex].mesh);
                this.boardPiecesArray.splice(targetIndex, 1);
            }
        }

        if (fromIndex !== -1) {
            if (pieceType) {
                this.boardPiecesArray[fromIndex].pieceType = pieceType;

                this.scene.remove(this.boardPiecesArray[fromIndex].mesh);

                this.boardPiecesArray[fromIndex].mesh = this.getTargetMesh(pieceType);
                const position = getMeshPosition(this.boardPiecesArray[fromIndex].rowIndex, this.boardPiecesArray[fromIndex].colIndex);
                this.boardPiecesArray[fromIndex].mesh.position.set(position.x, position.y, position.z);
                this.boardPiecesArray[fromIndex].mesh.scale.set(modelSize, modelSize, modelSize);
                this.boardPiecesArray[fromIndex].mesh.rotation.y = pieceType === pieceType.toUpperCase() ? Math.PI : 0;

                this.scene.add(this.boardPiecesArray[fromIndex].mesh);
            }

            this.movePiece(this.boardPiecesArray[fromIndex], toMatrixIndex.rowIndex, toMatrixIndex.colIndex);
        }

        if (castling.whiteLong) {
            const matrixIndex = getMatrixIndexFromFen('A1');
            const rook = this.boardPiecesArray.filter((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);
            const targetIndex = getMatrixIndexFromFen('D1');

            this.movePiece(rook[0], targetIndex.rowIndex, targetIndex.colIndex);
        } else if (castling.whiteShort) {
            const matrixIndex = getMatrixIndexFromFen('H1');
            const rook = this.boardPiecesArray.filter((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);
            const targetIndex = getMatrixIndexFromFen('F1');

            this.movePiece(rook[0], targetIndex.rowIndex, targetIndex.colIndex);
        } else if (castling.blackLong) {
            const matrixIndex = getMatrixIndexFromFen('A8');
            const rook = this.boardPiecesArray.filter((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);
            const targetIndex = getMatrixIndexFromFen('D8');

            this.movePiece(rook[0], targetIndex.rowIndex, targetIndex.colIndex);
        } else if (castling.blackShort) {
            const matrixIndex = getMatrixIndexFromFen('H8');
            const rook = this.boardPiecesArray.filter((item) => item.rowIndex === matrixIndex.rowIndex && item.colIndex === matrixIndex.colIndex);
            const targetIndex = getMatrixIndexFromFen('F8');

            this.movePiece(rook[0], targetIndex.rowIndex, targetIndex.colIndex);
        }

        if (this.selectedPiece) {
            this.selectedPiece.mesh.position.y = this.selectedPiece.currentY;
            this.selectedPiece = null;
        }
        this.possibleMoves = [];
    }

    handleUnSelectPiece() {
        if (this.selectedPiece)
            this.selectedPiece.mesh.position.y = this.selectedPiece.currentY;
        this.selectedPiece = null;
        this.possibleMoves = [];
    }

    handleRemainingTime(params) {
        const { remainingTime } = params;
        this.setState({
            remainingTime: remainingTime
        })
    }

    handleActivateItem(params) {
        const { obstacleArray, userItems } = params;

        const myItems = userItems[this.socket.id];
        this.setState({
            myItems: myItems
        });

        this.setObstacles(obstacleArray);
    }

    handleItemInfo(params) {
        if (params.randomItems) {
            if (this.itemMeshes) {
                for (let i = 0; i < this.itemMeshes.length; i++) {
                    this.scene.remove(this.itemMeshes[i].mesh);
                }
            }

            this.randomItems = params.randomItems;

            this.itemMeshes = [];
            this.randomItems.forEach((item) => {
                const newMesh = {};
                newMesh.position = item.position;
                newMesh.type = item.type;

                if (newMesh.type !== heroItems['thunderstorm']) {
                    let texture;
                    if (newMesh.type === heroItems['iceWall']) {
                        texture = new THREE.TextureLoader().load(iceWall);
                    } else if (newMesh.type === heroItems['petrify']) {
                        texture = new THREE.TextureLoader().load(petrify);
                    } else if (newMesh.type === heroItems['jumpyShoe']) {
                        texture = new THREE.TextureLoader().load(jumpyShoe);
                    } else if (newMesh.type === heroItems['springPad']) {
                        texture = new THREE.TextureLoader().load(springPad);
                    } else if (newMesh.type === heroItems['thunderstorm']) {
                        texture = new THREE.TextureLoader().load(thunderstorm);
                    }

                    const itemGeo = new THREE.PlaneBufferGeometry(0.8, 0.8, 100, 100)
                    const itemMaterial = new THREE.MeshStandardMaterial({
                        side: THREE.DoubleSide,
                        roughness: 1,
                        metalness: 0,
                        refractionRatio: 0,
                        map: texture,
                        transparent: true,
                    });
                    const itemMesh = new THREE.Mesh(itemGeo, itemMaterial);

                    itemMesh.rotateX(ang2Rad(this.side === 'white' ? -90 : 90));
                    itemMesh.rotateY(ang2Rad(this.side === 'white' ? 0 : 180));

                    const itemIndex = getMatrixIndexFromFen(newMesh.position);
                    itemMesh.position.set(itemIndex.colIndex * tileSize - tileSize * 3.5, 0.6, -(itemIndex.rowIndex * tileSize - tileSize * 3.5));

                    this.scene.add(itemMesh);

                    newMesh.mesh = itemMesh;

                    this.itemMeshes.push(newMesh);
                }
            })
        }

        if (params.userItems) {
            const myItems = params.userItems[this.socket.id];
            this.setState({
                myItems: myItems
            });
        }

        if (params.obstacleArray) {
            this.setObstacles(params.obstacleArray)
        }
    }

    handleSendDrawRequest() {
        this.setState({
            showDrawRequestModal: true
        })
    }

    handleDrawMatch() {
        this.isDrawMatch = true;
        this.setState({
            showDrawModal: true,
        })
    }

    /***************************************************************************************************************************/

    render() {
        return (
            <div className="GameScene">
                <div className="game-container">
                    <div className="game-canvas" ref={(ref) => (this.container = ref)}></div>
                    <GameStateHeader
                        opponentName={this.state && this.state.opponentName}
                        myTurn={this.state && this.state.myTurn}
                        remainingTime={this.state && this.state.remainingTime}
                    />
                    <GameStateFooter
                        showInventoryAction={() => this.setState({ showInventory: !this.state.showInventory })}
                        quitAction={() => this.setState({ showConfirmModal: true })}
                        sendDrawRequest={this.sendDrawRequest.bind(this)}
                    />
                </div>

                {/* Pawn transform modal when pawn reaches the endpoint */}
                <PawnModal
                    show={this.state && this.state.showPieceSelectModal}
                    pawnTransform={this.pawnTransform.bind(this)}
                />

                {/* Claim modal */}
                <Claim show={this.state && this.state.showClaimModal} msg={`Congratulation, You won ${this.state && this.state.numConsecutiveWins} matches in a row. You earn ${this.state && this.state.bonusReward} LGG more!`} onClickClaim={this.onClickClaim} btnText={this.state && this.state.wallet ? "Claim Reward" : "Connect Wallet"} />

                {/* Victory modal */}
                <Victory
                    show={this.state && this.state.showVictoryModal}
                    tax={this.state && this.state.tax}
                    roomName={this.props.roomName}
                    onClickLLGSymbol={this.onClickLLGSymbol}
                    wallet={this.state && this.state.myWallet}
                    player1Address={this.state && this.state.myWallet}
                    player2Address={this.state && this.state.opponentWallet}
                    winnerAddress={this.state && this.state.winnerWallet}
                    betAmount={this.state && this.state.betAmount}
                    difficulty={this.state && this.state.difficulty}
                />

                {/* Lost Modal */}
                <Loser
                    show={this.state && this.state.showLoseModal}
                    msg={"You are lost"}
                    betAmount={this.state && this.state.betAmount}
                    difficulty={this.state && this.state.difficulty}
                />

                {/* leave room notification popup */}
                <Popup
                    show={this.state && this.state.showLeaveNotificationModal}
                    type={"leaveNotification"}
                    message={this.state && this.state.showLeaveNotificationMessage}
                />

                <Inventory
                    show={this.state && this.state.showInventory}
                    items={this.state && this.state.myItems}
                    myTurn={this.state && this.state.myTurn}
                    selectItem={this.selectItem.bind(this)}
                    currentItem={this.state && this.state.currentItem}
                />

                {/* loading screen */}
                {this.state && this.state.showWaitingModal ? (
                    <Loading title={this.state.waitingModalTitle} onClickRefund={this.onClickRefund} roomName={this.props.roomName} />
                ) : null}

                {/* Invite friend modal */}
                <InviteFriend
                    show={this.state && this.state.showInviteModal}
                    hideAction={() => this.setState({ showInviteModal: false })}
                    roomId={this.state && this.state.roomId}
                />

                <Confirm
                    show={this.state && this.state.showConfirmModal}
                    msg={"Do you really want to go back?"}
                    path={"/"}
                    hideAction={() => this.setState({ showConfirmModal: false })}
                    onQuitGame={this.handleQuitGame}
                    betAmount={this.state && this.state.betAmount}
                    difficulty={this.state && this.state.difficulty}
                ></Confirm>

                {/* match draw notification popup */}
                <Popup
                    show={this.state && this.state.showDrawRequestModal}
                    type={"drawRequest"}
                    message={"The opponent player wants to draw the match. Are you agree with it?"}
                    agreeAction={() => this.replyDrawRequest(true)}
                    disAgreeAction={() => this.replyDrawRequest(false)}
                />

                {/* Show Draw modal */}
                <Loser
                    show={this.state && this.state.showDrawModal}
                    msg={"This match has drawn."}
                    onClickDrawHome={this.onClickDrawHome}
                />
            </div>
        );
    }
}