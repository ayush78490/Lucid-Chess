use gmeta::{In, InOut, Metadata, Out};
use gstd::{prelude::*, ActorId};

pub struct ProgramMetadata;

// Import your types from lib
use chess_betting::*;

impl Metadata for ProgramMetadata {
    type Init = In<()>;
    type Handle = InOut<Action, Result<Event, String>>;
    type Reply = ();
    type Others = ();
    type Signal = ();
    type State = Out<ChessBetting>;
}
