"""Administrator routes for dashboard statistics, users, reports, and claim review."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_db, require_admin
from app.models.entities import Claim, Item, User
from app.schemas.schemas import (
    ClaimOut,
    ClaimReviewRequest,
    DashboardStats,
    ItemOut,
    UserOut,
)

router = APIRouter(
    prefix="/api/admin",
    tags=["Administration"],
    dependencies=[Depends(require_admin)],
)


@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard(session: Session = Depends(get_db)) -> DashboardStats:
    return DashboardStats(
        lost=session.scalar(
            select(func.count()).select_from(Item).where(Item.kind == "lost")
        )
        or 0,
        found=session.scalar(
            select(func.count()).select_from(Item).where(Item.kind == "found")
        )
        or 0,
        returned=session.scalar(
            select(func.count()).select_from(Item).where(Item.status == "returned")
        )
        or 0,
        pending_claims=session.scalar(
            select(func.count()).select_from(Claim).where(Claim.status == "pending")
        )
        or 0,
    )


@router.get("/users", response_model=list[UserOut])
def list_users(
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    session: Session = Depends(get_db),
) -> list[User]:
    return list(
        session.scalars(
            select(User)
            .order_by(User.created_at.desc(), User.id.desc())
            .offset(offset)
            .limit(limit)
        ).all()
    )


@router.get("/items", response_model=list[ItemOut])
def list_admin_items(
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    session: Session = Depends(get_db),
) -> list[Item]:
    return list(
        session.scalars(
            select(Item)
            .order_by(Item.created_at.desc(), Item.id.desc())
            .offset(offset)
            .limit(limit)
        ).all()
    )


@router.get("/claims", response_model=list[ClaimOut])
def list_admin_claims(
    offset: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    session: Session = Depends(get_db),
) -> list[Claim]:
    return list(
        session.scalars(
            select(Claim)
            .order_by(Claim.created_at.desc(), Claim.id.desc())
            .offset(offset)
            .limit(limit)
        ).all()
    )


@router.put("/claims/{claim_id}", response_model=ClaimOut)
def review_claim(
    claim_id: int,
    body: ClaimReviewRequest,
    session: Session = Depends(get_db),
) -> Claim:
    # Row-level locks prevent concurrent approvals on PostgreSQL.
    claim = session.scalar(
        select(Claim).where(Claim.id == claim_id).with_for_update()
    )
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    item = session.scalar(
        select(Item).where(Item.id == claim.item_id).with_for_update()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    invalid_pending = body.status in ("approved", "rejected") and claim.status != "pending"
    invalid_return = body.status == "returned" and claim.status != "approved"
    if invalid_pending or invalid_return:
        raise HTTPException(status_code=409, detail="Invalid claim status transition")

    if body.status == "approved":
        competing = session.scalar(
            select(Claim).where(
                Claim.item_id == claim.item_id,
                Claim.id != claim.id,
                Claim.status.in_(["approved", "returned"]),
            )
        )
        if competing:
            raise HTTPException(
                status_code=409, detail="Another claim is already approved"
            )

    claim.status = body.status
    claim.review_note = body.review_note.strip()
    if body.status == "returned":
        item.status = "returned"

    session.commit()
    session.refresh(claim)
    return claim
