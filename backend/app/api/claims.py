"""Private ownership claim submission and claimant lookup."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_db
from app.api.items import get_item_or_404
from app.models.entities import Claim, User
from app.schemas.schemas import ClaimIn, ClaimOut

router = APIRouter(prefix="/api/claims", tags=["Claims"])


@router.post("", response_model=ClaimOut, status_code=201)
def create_claim(
    body: ClaimIn,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_db),
) -> Claim:
    item = get_item_or_404(session, body.item_id)
    if item.owner_id == user.id:
        raise HTTPException(status_code=403, detail="You cannot claim your own report")
    if item.kind != "found" or item.status != "active":
        raise HTTPException(
            status_code=409, detail="Only active found items may be claimed"
        )
    if session.scalar(
        select(Claim).where(Claim.item_id == item.id, Claim.claimant_id == user.id)
    ):
        raise HTTPException(status_code=409, detail="Claim already submitted")

    claim = Claim(
        item_id=item.id,
        claimant_id=user.id,
        identifying_details=body.identifying_details,
    )
    session.add(claim)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(status_code=409, detail="Claim already submitted")
    session.refresh(claim)
    return claim


@router.get("/my", response_model=list[ClaimOut])
def list_my_claims(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_db),
) -> list[Claim]:
    return list(
        session.scalars(
            select(Claim)
            .where(Claim.claimant_id == user.id)
            .order_by(Claim.created_at.desc(), Claim.id.desc())
        ).all()
    )
